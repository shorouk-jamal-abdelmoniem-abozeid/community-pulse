import type { Category, ImageChange, Need, NeedFormValues, NewNeedInput } from '../types';
import { supabase } from './supabase';

export const PAGE_SIZE = 9;

// The public list only shows needs that have been reviewed. (RLS would also let a logged-in user see their own
// pending needs, but those do not belong in the public list.)
const PUBLIC_STATUSES = ['approved', 'under_review', 'in_progress', 'resolved'];

export const CATEGORY_COLUMNS = 'id, slug, name_ar, name_en';
export const NEED_COLUMNS = 'id, title, description, governorate, city, status, created_at, created_by, image_path, votes_count';
// Detail pages also read the moderator note. It is a user-visible note, so lists do not need it.
const NEED_DETAIL_COLUMNS = `${NEED_COLUMNS}, admin_note`;

export function client() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

/** Characters that have a special meaning inside a PostgREST filter or an ILIKE pattern are removed. */
export function cleanSearch(text: string): string {
  return text.replace(/[%_,()"\\*]/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await client()
    .from('categories')
    .select(CATEGORY_COLUMNS)
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw error;
  return (data ?? []) as unknown as Category[];
}

interface NeedsQuery {
  search: string;
  categorySlug: string; // "" = all categories
  page: number; // starts at 1
}

export async function fetchNeeds({ search, categorySlug, page }: NeedsQuery): Promise<{ items: Need[]; total: number }> {
  // "!inner" turns the category join into a filter, so we can filter by the category slug in one request.
  const categories = categorySlug ? `categories!inner(${CATEGORY_COLUMNS})` : `categories(${CATEGORY_COLUMNS})`;

  let query = client()
    .from('needs')
    .select(`${NEED_COLUMNS}, ${categories}`, { count: 'exact' })
    .in('status', PUBLIC_STATUSES);

  if (categorySlug) query = query.eq('categories.slug', categorySlug);

  const text = cleanSearch(search);
  if (text) query = query.or(`title.ilike.%${text}%,description.ilike.%${text}%`);

  const from = (page - 1) * PAGE_SIZE;
  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, from + PAGE_SIZE - 1);

  if (error) {
    if (error.code === 'PGRST103') return { items: [], total: 0 }; // the requested page is past the last page
    throw error;
  }
  return { items: (data ?? []) as unknown as Need[], total: count ?? 0 };
}

/** Returns null when the need does not exist OR the current user is not allowed to see it (RLS). */
export async function fetchNeedById(id: string): Promise<Need | null> {
  const { data, error } = await client()
    .from('needs')
    .select(`${NEED_DETAIL_COLUMNS}, categories(${CATEGORY_COLUMNS})`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Need | null;
}

/** Author name from the public_profiles view (the profiles table itself is private). Never throws. */
export async function fetchAuthorName(userId: string): Promise<string | null> {
  const { data, error } = await client().from('public_profiles').select('full_name').eq('id', userId).maybeSingle();
  if (error) {
    console.error('[Community Pulse] Failed to load author name:', error);
    return null;
  }
  return (data as unknown as { full_name: string | null } | null)?.full_name ?? null;
}

/**
 * Creates a need owned by `userId`. Only the fields the user fills in are sent: the status defaults to
 * 'pending' and a database trigger forces it for non-admins, so a user can never publish their own need.
 */
export async function createNeed(input: NewNeedInput, userId: string): Promise<string> {
  const { data, error } = await client()
    .from('needs')
    .insert({
      title: input.title,
      description: input.description,
      category_id: input.categoryId,
      governorate: input.governorate,
      city: input.city,
      image_path: input.imagePath ?? null,
      created_by: userId,
    })
    .select('id')
    .single();
  if (error) throw error;
  return (data as unknown as { id: string }).id;
}

// ---------- Optional image (Supabase Storage bucket "need-images", created in migration 004) ----------

const IMAGE_BUCKET = 'need-images';

export const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB, same limit as the bucket

/**
 * Uploads the image to "<user-id>/<random-name>.<ext>" and returns that path.
 * The storage policy only allows users to write inside the folder named after their own user id.
 */
export async function uploadNeedImage(file: File, userId: string): Promise<string> {
  const ext = IMAGE_TYPES[file.type] ?? 'jpg';
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const path = `${userId}/${name}.${ext}`;
  const { error } = await client().storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

/** Deletes an uploaded image (used to clean up when saving the need failed after the upload). Never throws. */
export async function removeNeedImage(path: string): Promise<void> {
  const { error } = await client().storage.from(IMAGE_BUCKET).remove([path]);
  if (error) console.error('[Community Pulse] Could not remove the uploaded image:', error);
}

/** Public URL of a stored image, or null when there is no image (or Supabase is not configured). */
export function needImageUrl(path: string | null, bucket: string = IMAGE_BUCKET): string | null {
  if (!path || !supabase) return null;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

// ---------- Stage 2B: edit / delete the user's own pending needs ----------
//
// Who may do this is decided by the database, not by this code: RLS `needs_update_own_pending` / `needs_delete_own_pending`
// (own row AND status = 'pending'), trigger `needs_guard_update` (moderation columns) and the column / table grants of
// migration 013. The `.eq('status', 'pending')` filters below are only a courtesy so that the "0 rows" case is explicit.

/** Error code used when an update / delete changed 0 rows: the need is not the user's, is no longer pending, or is gone. */
export const NOT_EDITABLE_CODE = 'CP_NOT_EDITABLE';
/** Error code used when the new photo could not be uploaded (so nothing was saved). */
export const IMAGE_UPLOAD_CODE = 'CP_IMAGE_UPLOAD';

function codedError(message: string, code: string): Error {
  return Object.assign(new Error(message), { code });
}

/**
 * Updates the editable fields of a need. `imagePath`: undefined = leave the stored photo alone, null = no photo,
 * string = new photo. PostgREST answers "200 with no rows" (not an error) when RLS hides the row, so the result is checked.
 */
export async function updateNeed(id: string, input: NewNeedInput): Promise<void> {
  const changes: Record<string, string | null> = {
    title: input.title,
    description: input.description,
    category_id: input.categoryId,
    governorate: input.governorate,
    city: input.city,
  };
  if (input.imagePath !== undefined) changes.image_path = input.imagePath;
  const { data, error } = await client().from('needs').update(changes).eq('id', id).eq('status', 'pending').select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw codedError('The need was not updated (not yours, not pending, or deleted)', NOT_EDITABLE_CODE);
}

/** Deletes a need row. Same "0 rows" rule as updateNeed. The photo in storage is handled by deleteOwnNeed. */
export async function deleteNeed(id: string): Promise<void> {
  const { data, error } = await client().from('needs').delete().eq('id', id).eq('status', 'pending').select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw codedError('The need was not deleted (not yours, not pending, or already deleted)', NOT_EDITABLE_CODE);
}

/** Storage policies only let a user touch files inside their own "<user-id>/" folder, so do not even try others. */
export function ownsImagePath(path: string, userId: string): boolean {
  return path.startsWith(`${userId}/`);
}

/**
 * Saves an edit with the photo handled safely. Order matters so that a failure never loses data:
 *  1. upload the new photo (if any)  -> on failure nothing has changed;
 *  2. update the row                 -> on failure the new upload is removed again, the old photo is untouched;
 *  3. only after the row is saved, delete the old photo from storage (best effort, never throws).
 */
export async function saveNeedEdit(args: { need: Pick<Need, 'id' | 'image_path'>; values: NeedFormValues; image: ImageChange; userId: string }): Promise<void> {
  const { need, values, image, userId } = args;
  let uploaded: string | null = null;
  let imagePath: string | null | undefined; // undefined = keep

  if (image.kind === 'replace') {
    try {
      uploaded = await uploadNeedImage(image.file, userId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : (err as { message?: string } | null)?.message ?? 'upload failed';
      throw codedError(message, IMAGE_UPLOAD_CODE);
    }
    imagePath = uploaded;
  } else if (image.kind === 'remove') {
    imagePath = null;
  }

  try {
    await updateNeed(need.id, { ...values, imagePath });
  } catch (err: unknown) {
    if (uploaded) await removeNeedImage(uploaded); // do not leave an unused photo in storage
    throw err;
  }

  const old = need.image_path;
  if (old && imagePath !== undefined && old !== imagePath && ownsImagePath(old, userId)) await removeNeedImage(old);
}

/** Deletes the user's own pending need: the row first, then (best effort) its photo. */
export async function deleteOwnNeed(need: Pick<Need, 'id' | 'image_path'>, userId: string): Promise<void> {
  await deleteNeed(need.id);
  if (need.image_path && ownsImagePath(need.image_path, userId)) await removeNeedImage(need.image_path);
}

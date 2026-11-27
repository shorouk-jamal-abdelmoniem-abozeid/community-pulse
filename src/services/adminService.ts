import type { Need, NeedStats, NeedStatus } from '../types';
import { CATEGORY_COLUMNS, NEED_COLUMNS, cleanSearch, client } from './needsService';

// Nothing in this file checks "is the user an admin" in JavaScript. The database does it:
// RLS lets an admin see and update every need, and everyone else only the rows the normal policies allow.
// (The UI also hides admin pages from regular users, but that is only for convenience.)

export const ADMIN_PAGE_SIZE = 10;

async function countNeeds(status?: NeedStatus): Promise<number> {
  let query = client().from('needs').select('id', { count: 'exact', head: true });
  if (status) query = query.eq('status', status);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function fetchNeedStats(): Promise<NeedStats> {
  const [total, pending, approved, rejected, under_review, in_progress, resolved] = await Promise.all([
    countNeeds(),
    countNeeds('pending'),
    countNeeds('approved'),
    countNeeds('rejected'),
    countNeeds('under_review'),
    countNeeds('in_progress'),
    countNeeds('resolved'),
  ]);
  return { total, pending, approved, rejected, under_review, in_progress, resolved };
}

interface AdminNeedsQuery {
  search: string;
  status: string; // "" = every status
  page: number; // starts at 1
  pageSize?: number;
}

/** Needs in ANY status. Regular users never get the non-public ones back, because RLS filters them out. */
export async function fetchAdminNeeds({ search, status, page, pageSize = ADMIN_PAGE_SIZE }: AdminNeedsQuery): Promise<{ items: Need[]; total: number }> {
  let query = client()
    .from('needs')
    .select(`${NEED_COLUMNS}, categories(${CATEGORY_COLUMNS})`, { count: 'exact' });

  if (status) query = query.eq('status', status);

  const text = cleanSearch(search);
  if (text) query = query.or(`title.ilike.%${text}%,description.ilike.%${text}%,city.ilike.%${text}%`);

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, from + pageSize - 1);

  if (error) {
    if (error.code === 'PGRST103') return { items: [], total: 0 }; // page past the last page
    throw error;
  }
  return { items: (data ?? []) as unknown as Need[], total: count ?? 0 };
}

/**
 * Approve or reject a need. If the database refuses (not an admin) PostgREST may answer "0 rows updated"
 * instead of an error, so an empty result is treated as a permission failure too.
 */
export async function updateNeedStatus(id: string, status: 'approved' | 'rejected'): Promise<void> {
  const { data, error } = await client().from('needs').update({ status }).eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw Object.assign(new Error('No row was updated: not allowed, or the need no longer exists'), { code: '42501' });
}

/** Statuses an admin can move a need to from the details page. Moving a need back to "pending" is not offered. */
export const REVIEW_STATUSES = ['approved', 'under_review', 'in_progress', 'resolved', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/**
 * Saves a status change and/or the moderator note in ONE update, so a rejection reason is stored together with
 * the rejection. Only the fields that are provided are sent (a note-only edit does not touch `status`, so no
 * notification is created). `adminNote: null` clears the note.
 * Like updateNeedStatus, "0 rows updated" is treated as a permission failure.
 */
export async function updateNeedReview(id: string, changes: { status?: ReviewStatus; adminNote?: string | null }): Promise<void> {
  const patch: { status?: ReviewStatus; admin_note?: string | null } = {};
  if (changes.status !== undefined) patch.status = changes.status;
  if (changes.adminNote !== undefined) patch.admin_note = changes.adminNote;
  if (Object.keys(patch).length === 0) return;
  const { data, error } = await client().from('needs').update(patch).eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw Object.assign(new Error('No row was updated: not allowed, or the need no longer exists'), { code: '42501' });
}

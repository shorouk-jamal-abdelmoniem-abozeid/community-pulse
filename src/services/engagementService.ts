import type { Comment } from '../types';
import { client } from './needsService';

// Voting and comments. Permissions live in the database (RLS + triggers, migrations 002/003/007), not here:
// a guest, or a user touching somebody else's row, is refused by Supabase even if this code is bypassed.

/** Statuses a need can be supported in (mirrors the `votes_insert` policy). */
export const VOTABLE_STATUSES = ['approved', 'under_review', 'in_progress'];
/** Statuses a need can be commented on in (mirrors `comments_insert`, i.e. public needs). */
export const COMMENTABLE_STATUSES = ['approved', 'under_review', 'in_progress', 'resolved'];
export const MAX_COMMENT_LENGTH = 2000;

// ---------- Votes ----------

/** The counter is maintained by a trigger, so reading it back always gives the accurate number. */
export async function fetchVotesCount(needId: string): Promise<number> {
  const { data, error } = await client().from('needs').select('votes_count').eq('id', needId).maybeSingle();
  if (error) throw error;
  return (data as unknown as { votes_count: number } | null)?.votes_count ?? 0;
}

/** RLS only lets a user read their own votes, so this answers "did *I* vote?". */
export async function hasVoted(needId: string, userId: string): Promise<boolean> {
  const { data, error } = await client().from('votes').select('id').eq('need_id', needId).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function addVote(needId: string, userId: string): Promise<void> {
  const { error } = await client().from('votes').insert({ need_id: needId, user_id: userId });
  // 23505 = the unique (need_id, user_id) constraint: the vote already exists, which is the state we wanted.
  if (error && error.code !== '23505') throw error;
}

export async function removeVote(needId: string, userId: string): Promise<void> {
  const { error } = await client().from('votes').delete().eq('need_id', needId).eq('user_id', userId);
  if (error) throw error;
}

// ---------- Comments ----------

const COMMENT_COLUMNS = 'id, user_id, body, is_hidden, created_at, updated_at';
type CommentRow = Omit<Comment, 'author'>;

async function withAuthors(rows: CommentRow[]): Promise<Comment[]> {
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const names = new Map<string, string | null>();
  if (ids.length) {
    const { data, error } = await client().from('public_profiles').select('id, full_name').in('id', ids);
    if (error) console.error('[Community Pulse] Failed to load comment authors:', error); // names are optional
    for (const p of (data ?? []) as unknown as { id: string; full_name: string | null }[]) names.set(p.id, p.full_name);
  }
  return rows.map((r) => ({ ...r, author: names.get(r.user_id) ?? null }));
}

/** Visible comments, oldest first. RLS hides other people's hidden comments (the author and admins still get them). */
export async function fetchComments(needId: string): Promise<Comment[]> {
  const { data, error } = await client().from('comments').select(COMMENT_COLUMNS).eq('need_id', needId).order('created_at').order('id');
  if (error) throw error;
  return withAuthors((data ?? []) as unknown as CommentRow[]);
}

export async function addComment(needId: string, userId: string, body: string): Promise<Comment> {
  const { data, error } = await client().from('comments').insert({ need_id: needId, user_id: userId, body }).select(COMMENT_COLUMNS).single();
  if (error) throw error;
  const [comment] = await withAuthors([data as unknown as CommentRow]);
  return comment;
}

/** PostgREST answers "0 rows" (not an error) when RLS refuses an update/delete, so an empty result is a permission failure. */
function requireRow(data: unknown): void {
  if (!data) throw Object.assign(new Error('No row was changed: not allowed, or the comment no longer exists'), { code: '42501' });
}

export async function updateComment(id: string, body: string): Promise<void> {
  const { data, error } = await client().from('comments').update({ body }).eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  requireRow(data);
}

export async function deleteComment(id: string): Promise<void> {
  const { data, error } = await client().from('comments').delete().eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  requireRow(data);
}

/** Admin moderation. A non-admin is refused by the database (trigger comments_guard + RLS). */
export async function setCommentHidden(id: string, hidden: boolean): Promise<void> {
  const { data, error } = await client().from('comments').update({ is_hidden: hidden }).eq('id', id).select('id').maybeSingle();
  if (error) throw error;
  requireRow(data);
}

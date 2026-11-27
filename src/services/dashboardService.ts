import type { Need } from '../types';
import { CATEGORY_COLUMNS, NEED_COLUMNS, client } from './needsService';

// Everything here only READS the signed-in user's own rows. The database enforces it (RLS):
// `votes_select_own`, `comments_select` (own rows are always readable) and `needs_select` (own needs in every status).
// The ".eq(user)" filters are there so an admin (who may read everything) also gets only their own data on this page.

export interface MyVote {
  created_at: string;
  need: Need;
}

export interface MyComment {
  id: string;
  body: string;
  is_hidden: boolean;
  created_at: string;
  need: { id: string; title: string } | null; // null when the need is no longer visible to the user
}

export async function fetchMyNeeds(userId: string): Promise<Need[]> {
  const { data, error } = await client()
    .from('needs')
    .select(`${NEED_COLUMNS}, categories(${CATEGORY_COLUMNS})`)
    .eq('created_by', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Need[];
}

export async function fetchMyVotes(userId: string): Promise<MyVote[]> {
  const { data, error } = await client()
    .from('votes')
    .select(`created_at, needs(${NEED_COLUMNS}, categories(${CATEGORY_COLUMNS}))`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as unknown as { created_at: string; needs: Need | null }[];
  // A voted need that is no longer visible (e.g. later rejected) comes back as null: skip it.
  return rows.flatMap((r) => (r.needs ? [{ created_at: r.created_at, need: r.needs }] : []));
}

export async function fetchMyComments(userId: string): Promise<MyComment[]> {
  const { data, error } = await client()
    .from('comments')
    .select('id, body, is_hidden, created_at, needs(id, title)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as unknown as (Omit<MyComment, 'need'> & { needs: MyComment['need'] })[];
  return rows.map(({ needs, ...c }) => ({ ...c, need: needs }));
}

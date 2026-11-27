import type { Initiative } from '../types';
import { client } from './needsService';

// Who may join / leave is decided by RLS on initiative_participants (migration 008). Reading is open for published initiatives.

export const INITIATIVE_IMAGE_BUCKET = 'initiative-images';
const COLUMNS = 'id, title, description, governorate, city, image_path, organizer, status, created_at';

export async function fetchInitiatives(): Promise<Initiative[]> {
  const { data, error } = await client().from('initiatives').select(COLUMNS).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Initiative[];
}

export async function fetchInitiative(id: string): Promise<Initiative | null> {
  const { data, error } = await client().from('initiatives').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as unknown as Initiative | null;
}

/** Participant counts of every initiative, keyed by initiative id (initiatives nobody joined are missing = 0). */
export async function fetchParticipantCounts(): Promise<Map<string, number>> {
  const { data, error } = await client().rpc('get_initiative_participant_counts');
  if (error) throw error;
  const counts = new Map<string, number>();
  for (const r of (data ?? []) as unknown as { initiative_id: string; participants: number }[]) counts.set(r.initiative_id, Number(r.participants));
  return counts;
}

export async function hasJoined(initiativeId: string, userId: string): Promise<boolean> {
  const { data, error } = await client().from('initiative_participants').select('user_id').eq('initiative_id', initiativeId).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function joinInitiative(initiativeId: string, userId: string): Promise<void> {
  const { error } = await client().from('initiative_participants').insert({ initiative_id: initiativeId, user_id: userId });
  if (error && error.code !== '23505') throw error; // 23505 = already joined (primary key): that is the state we wanted
}

export async function leaveInitiative(initiativeId: string, userId: string): Promise<void> {
  const { error } = await client().from('initiative_participants').delete().eq('initiative_id', initiativeId).eq('user_id', userId);
  if (error) throw error;
}

/** Participants of one initiative (reads the public count function). */
export async function fetchParticipantCount(initiativeId: string): Promise<number> {
  return (await fetchParticipantCounts()).get(initiativeId) ?? 0;
}

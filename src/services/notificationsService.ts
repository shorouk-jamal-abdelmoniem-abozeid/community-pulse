import type { AppNotification } from '../types';
import { client } from './needsService';

// Notifications are created only by database triggers (SECURITY DEFINER). Users can read their own and change `is_read` only
// (RLS policies in 003 + column grant). Nothing here can create a notification or read somebody else's.

/** Window event used to tell the navbar badge that the unread count may have changed. */
export const NOTIFICATIONS_CHANGED = 'cp:notifications-changed';
const notifyChanged = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await client()
    .from('notifications')
    .select('id, type, is_read, created_at, need_id, needs(id, title)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as AppNotification[];
}

export async function fetchUnreadCount(): Promise<number> {
  const { count, error } = await client().from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
  if (error) throw error;
  return count ?? 0;
}

export async function markAsRead(id: string): Promise<void> {
  const { error } = await client().from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw error;
  notifyChanged();
}

export async function markAllAsRead(): Promise<void> {
  const { error } = await client().from('notifications').update({ is_read: true }).eq('is_read', false); // RLS: own rows only
  if (error) throw error;
  notifyChanged();
}

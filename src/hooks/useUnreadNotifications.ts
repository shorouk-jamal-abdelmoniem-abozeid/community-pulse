import { useCallback, useEffect, useState } from 'react';
import { NOTIFICATIONS_CHANGED, fetchUnreadCount } from '../services/notificationsService';
import { useAuth } from './useAuth';

/** Number of unread notifications of the signed-in user (0 for guests). Refreshes when the page changes or when notifications are marked as read. */
export function useUnreadNotifications(refreshKey: string): number {
  const { user, configured } = useAuth();
  const [count, setCount] = useState(0);
  const userId = user?.id;

  const load = useCallback(() => {
    if (!configured || !userId) return setCount(0);
    fetchUnreadCount().then(setCount).catch((err: unknown) => console.error('[Community Pulse] Failed to load unread count:', err));
  }, [configured, userId]);

  useEffect(load, [load, refreshKey]);
  useEffect(() => {
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, load);
  }, [load]);
  return count;
}

import { useEffect, useState } from 'react';
import { Bell, Loader2, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useLocalized } from '../../hooks/useLocalized';
import { fetchNotifications, markAllAsRead, markAsRead } from '../../services/notificationsService';
import type { AppNotification } from '../../types';
import { cn } from '../../utils/cn';
import { errorDetail, errorKey } from '../../utils/errors';
import { formatDate } from '../../utils/format';

/** /notifications (logged-in users only). RLS returns only the signed-in user's notifications. */
export default function NotificationsPage() {
  const { t } = useTranslation('community');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    fetchNotifications()
      .then((rows) => active && setItems(rows))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load notifications:', err);
        if (active) setLoadError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function run(action: () => Promise<void>, update: (list: AppNotification[]) => AppNotification[]) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      setItems((list) => update(list ?? []));
    } catch (err: unknown) {
      console.error('[Community Pulse] Notification update failed:', err);
      setActionError(`${tn(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  const unread = items?.filter((n) => !n.is_read).length ?? 0;

  let content;
  if (loadError !== null) content = <StateMessage tone="error" icon={TriangleAlert} title={t('loadError')} detail={loadError} action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('retry')}</Button>} />;
  else if (!items) content = <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
  else if (items.length === 0) content = <StateMessage icon={Bell} title={t('notifications.empty.title')} text={t('notifications.empty.text')} />;
  else {
    content = (
      <ul className="divide-y divide-forest-800/10 rounded-2xl border border-forest-800/10 bg-white shadow-card">
        {items.map((n) => (
          <li key={n.id} className={cn('flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between', !n.is_read && 'bg-accent-100/40')}>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', n.is_read ? 'bg-cream-200 text-forest-800' : 'bg-accent-700 text-white')}>{n.is_read ? t('notifications.read') : t('notifications.new')}</span>
                <time dateTime={n.created_at} className="text-forest-800/60">{formatDate(n.created_at, lang)}</time>
              </p>
              <p className="mt-1 font-semibold text-forest-900">{t(`notifications.types.${n.type}`)}</p>
              {n.needs && <Link to={`/needs/${n.needs.id}`} dir="auto" className="mt-0.5 block break-words text-start text-sm text-forest-800/75 hover:text-accent-700">{n.needs.title}</Link>}
            </div>
            {!n.is_read && (
              <Button variant="outline" disabled={busy} onClick={() => void run(() => markAsRead(n.id), (l) => l.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))}>{t('notifications.markRead')}</Button>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('notifications.title')}</h1>
          <p className="mt-2 text-forest-800/70">{t('notifications.subtitle')}{items && unread > 0 ? ` · ${t('notifications.unread', { count: unread })}` : ''}</p>
        </div>
        {unread > 0 && <Button variant="outline" disabled={busy} onClick={() => void run(markAllAsRead, (l) => l.map((x) => ({ ...x, is_read: true })))}>{t('notifications.markAll')}</Button>}
      </div>
      {actionError && <div className="mt-4"><Alert variant="error">{actionError}</Alert></div>}
      <div className="mt-6">{content}</div>
    </Container>
  );
}

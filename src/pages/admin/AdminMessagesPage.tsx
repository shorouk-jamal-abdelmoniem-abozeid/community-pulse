import { useEffect, useState } from 'react';
import { Inbox, Loader2, MailCheck, MailOpen, Trash2, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import StateMessage from '../../components/ui/StateMessage';
import { useLocalized } from '../../hooks/useLocalized';
import { deleteContactMessage, fetchContactMessages, setContactMessageRead } from '../../services/contactService';
import type { ContactMessage } from '../../types';
import { errorDetail } from '../../utils/errors';

/** /admin/messages: messages sent through the contact form. RLS (migration 014) lets only admins read or change them. */
export default function AdminMessagesPage() {
  const { t } = useTranslation('admin');
  const { lang } = useLocalized();
  const [items, setItems] = useState<ContactMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    fetchContactMessages()
      .then((rows) => active && setItems(rows))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load contact messages:', err);
        if (active) setError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const run = async (action: () => Promise<void>, apply: (rows: ContactMessage[]) => ContactMessage[]) => {
    setActionError(false);
    try {
      await action();
      setItems((rows) => (rows ? apply(rows) : rows));
    } catch (err: unknown) {
      console.error('[Community Pulse] Contact message action failed:', err);
      setActionError(true);
    }
  };

  if (error !== null) {
    return <StateMessage tone="error" icon={TriangleAlert} title={t('messages.error.title')} text={t('messages.error.text')} detail={error} action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('messages.error.retry')}</Button>} />;
  }
  if (!items) return <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
  if (items.length === 0) return <StateMessage icon={Inbox} title={t('messages.empty.title')} text={t('messages.empty.text')} />;

  const unread = items.filter((m) => !m.is_read).length;
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-forest-800/70">{t('messages.summary', { total: items.length, unread })}</p>
      {actionError && <Alert variant="error">{t('messages.actionError')}</Alert>}
      <ul className="space-y-4">
        {items.map((m) => (
          <li key={m.id} className="rounded-2xl border border-forest-800/10 bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 dir="auto" className="min-w-0 break-words text-start text-lg font-bold text-forest-900">{m.subject}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m.is_read ? 'bg-cream-200 text-forest-800' : 'bg-accent-100 text-accent-700'}`}>{m.is_read ? t('messages.read') : t('messages.unread')}</span>
            </div>
            <p className="mt-1 text-sm text-forest-800/65">
              <span dir="auto">{m.name}</span> · <a dir="ltr" href={`mailto:${m.email}`} className="font-semibold text-forest-800 hover:text-accent-700">{m.email}</a> · {new Date(m.created_at).toLocaleString(lang === 'en' ? 'en-US' : 'ar-EG')}
            </p>
            <p dir="auto" className="mt-3 whitespace-pre-wrap break-words text-start leading-relaxed text-forest-800/85">{m.message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => run(() => setContactMessageRead(m.id, !m.is_read), (rows) => rows.map((r) => (r.id === m.id ? { ...r, is_read: !m.is_read } : r)))}>
                {m.is_read ? <MailOpen className="h-4 w-4" aria-hidden /> : <MailCheck className="h-4 w-4" aria-hidden />} {m.is_read ? t('messages.markUnread') : t('messages.markRead')}
              </Button>
              <Button variant="ghost" className="text-danger hover:bg-danger/5" onClick={() => { if (window.confirm(t('messages.confirmDelete'))) void run(() => deleteContactMessage(m.id), (rows) => rows.filter((r) => r.id !== m.id)); }}>
                <Trash2 className="h-4 w-4" aria-hidden /> {t('messages.delete')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

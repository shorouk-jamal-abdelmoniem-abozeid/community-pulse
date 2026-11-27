import { useState } from 'react';
import { MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '../../hooks/useLocalized';
import { MAX_COMMENT_LENGTH, deleteComment, updateComment } from '../../services/engagementService';
import type { MyComment } from '../../services/dashboardService';
import { errorDetail, errorKey } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import StateMessage from '../ui/StateMessage';
import TextAreaField from '../ui/TextAreaField';

/** The user's own comments with edit / delete. The database (RLS) refuses changes to anyone else's comment. */
export default function MyComments({ comments, onChanged }: { comments: MyComment[]; onChanged: () => void }) {
  const { t } = useTranslation('dashboard');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChanged();
    } catch (err: unknown) {
      console.error('[Community Pulse] Comment action failed:', err);
      setError(`${tn(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!editing) return;
    const body = editing.body.trim();
    if (!body) return setError(tn('comments.validation.required'));
    if (body.length > MAX_COMMENT_LENGTH) return setError(tn('comments.validation.long', { max: MAX_COMMENT_LENGTH }));
    void run(async () => {
      await updateComment(editing.id, body);
      setEditing(null);
    });
  }

  function remove(id: string) {
    if (window.confirm(tn('comments.confirmDelete'))) void run(() => deleteComment(id));
  }

  if (comments.length === 0) return <StateMessage icon={MessageSquare} title={t('comments.empty.title')} text={t('comments.empty.text')} />;

  const small = 'inline-flex items-center gap-1 text-xs font-semibold text-forest-800/70 hover:text-accent-700 disabled:opacity-50';
  return (
    <>
      {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
      <ul className="divide-y divide-forest-800/10">
        {comments.map((c) => (
          <li key={c.id} className="py-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              {c.need ? (
                <Link to={`/needs/${c.need.id}`} dir="auto" className="font-bold text-forest-900 hover:text-accent-700">{c.need.title}</Link>
              ) : (
                <span className="font-bold text-forest-800/60">{t('comments.needUnavailable')}</span>
              )}
              <time dateTime={c.created_at} className="text-forest-800/60">{formatDate(c.created_at, lang)}</time>
              {c.is_hidden && <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">{tn('comments.hidden')}</span>}
            </div>

            {editing?.id === c.id ? (
              <div className="mt-2 space-y-2">
                <TextAreaField label={tn('comments.label')} value={editing.body} maxLength={MAX_COMMENT_LENGTH} className="min-h-24" onChange={(e) => setEditing({ id: c.id, body: e.target.value })} />
                <div className="flex gap-2">
                  <Button onClick={save} disabled={busy}>{tn('comments.save')}</Button>
                  <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>{tn('comments.cancel')}</Button>
                </div>
              </div>
            ) : (
              <>
                <p dir="auto" className="mt-1 whitespace-pre-line break-words text-start leading-relaxed text-forest-900">{c.body}</p>
                <div className="mt-2 flex gap-4">
                  <button type="button" className={small} disabled={busy} onClick={() => setEditing({ id: c.id, body: c.body })}><Pencil className="h-3.5 w-3.5" aria-hidden /> {tn('comments.edit')}</button>
                  <button type="button" className={`${small} hover:!text-danger`} disabled={busy} onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5" aria-hidden /> {tn('comments.delete')}</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

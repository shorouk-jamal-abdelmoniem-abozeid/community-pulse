import { useEffect, useState, type FormEvent } from 'react';
import { EyeOff, Eye, Loader2, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useLocalized } from '../../hooks/useLocalized';
import {
  COMMENTABLE_STATUSES, MAX_COMMENT_LENGTH, addComment, deleteComment, fetchComments, setCommentHidden, updateComment,
} from '../../services/engagementService';
import type { Comment, NeedStatus } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import TextAreaField from '../ui/TextAreaField';

/** Comments of a need. Guests read; logged-in users write and manage their own; admins can hide/unhide or delete any. */
export default function CommentsSection({ needId, status }: { needId: string; status: NeedStatus }) {
  const { t } = useTranslation('needs');
  const { user, profile } = useAuth();
  const { lang } = useLocalized();
  const isAdmin = profile?.role === 'admin';
  const canComment = COMMENTABLE_STATUSES.includes(status);

  const [comments, setComments] = useState<Comment[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | undefined>();
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    fetchComments(needId)
      .then((rows) => active && setComments(rows))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load comments:', err);
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [needId, reloadKey]);

  /** Same checks as the database CHECK constraint (1-2000 characters after trimming). */
  function validate(text: string): string | undefined {
    const body = text.trim();
    if (!body) return t('comments.validation.required');
    if (body.length > MAX_COMMENT_LENGTH) return t('comments.validation.long', { max: MAX_COMMENT_LENGTH });
    return undefined;
  }

  /** Runs a database action; on failure shows a friendly message, otherwise runs `done`. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err: unknown) {
      console.error('[Community Pulse] Comment action failed:', err);
      setError(`${t(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = validate(draft);
    setDraftError(problem);
    if (problem || !user) return;
    void run(async () => {
      const created = await addComment(needId, user.id, draft.trim());
      setComments((list) => [...(list ?? []), created]);
      setDraft('');
    });
  }

  function saveEdit() {
    if (!editing) return;
    const problem = validate(editing.body);
    if (problem) return setError(problem);
    const { id, body } = editing;
    void run(async () => {
      await updateComment(id, body.trim());
      setEditing(null);
      setReloadKey((k) => k + 1);
    });
  }

  function remove(id: string) {
    if (!window.confirm(t('comments.confirmDelete'))) return;
    void run(async () => {
      await deleteComment(id);
      setComments((list) => (list ?? []).filter((c) => c.id !== id));
    });
  }

  function toggleHidden(c: Comment) {
    void run(async () => {
      await setCommentHidden(c.id, !c.is_hidden);
      setComments((list) => (list ?? []).map((x) => (x.id === c.id ? { ...x, is_hidden: !c.is_hidden } : x)));
    });
  }

  const small = 'inline-flex items-center gap-1 text-xs font-semibold text-forest-800/70 hover:text-accent-700 disabled:opacity-50';

  return (
    <section aria-labelledby="comments-title" className="mt-8 rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
      <h2 id="comments-title" className="flex items-center gap-2 text-xl font-extrabold text-forest-900">
        <MessageSquare className="h-5 w-5 text-accent-700" aria-hidden /> {t('comments.title')}
        {comments && <span className="text-base font-semibold text-forest-800/60">({comments.filter((c) => !c.is_hidden).length})</span>}
      </h2>

      {error && <div className="mt-4"><Alert variant="error">{error}</Alert></div>}

      {canComment && (
        <div className="mt-5">
          {user ? (
            <form onSubmit={submit} noValidate className="space-y-3">
              <TextAreaField
                label={t('comments.label')}
                placeholder={t('comments.placeholder')}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={MAX_COMMENT_LENGTH}
                error={draftError}
                className="min-h-24"
              />
              <Button type="submit" disabled={busy}>
                {busy && !editing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {t('comments.submit')}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-forest-800/70">
              <Link to="/login" state={{ from: `/needs/${needId}` }} className="font-bold text-forest-800 underline hover:text-accent-700">{t('comments.loginLink')}</Link> {t('comments.loginText')}
            </p>
          )}
        </div>
      )}

      <div className="mt-6">
        {loadError ? (
          <Alert variant="error">{t('comments.loadError')} <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="font-bold underline">{t('list.error.retry')}</button></Alert>
        ) : !comments ? (
          <p role="status" className="flex items-center gap-2 text-sm text-forest-800/70"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t('comments.loading')}</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-forest-800/70">{t('comments.empty')}</p>
        ) : (
          <ul className="divide-y divide-forest-800/10">
            {comments.map((c) => {
              const own = c.user_id === user?.id;
              const isEditing = editing?.id === c.id;
              return (
                <li key={c.id} className={`py-4 ${c.is_hidden ? 'opacity-70' : ''}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span dir="auto" className="font-bold text-forest-900">{c.author ?? t('details.anonymous')}</span>
                    <time dateTime={c.created_at} className="text-forest-800/60">{formatDate(c.created_at, lang)}</time>
                    {c.is_hidden && <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">{t('comments.hidden')}</span>}
                  </div>

                  {isEditing ? (
                    <div className="mt-2 space-y-2">
                      <TextAreaField label={t('comments.label')} value={editing.body} maxLength={MAX_COMMENT_LENGTH} className="min-h-24"
                        onChange={(e) => setEditing({ id: c.id, body: e.target.value })} />
                      <div className="flex gap-2">
                        <Button onClick={saveEdit} disabled={busy}>{t('comments.save')}</Button>
                        <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>{t('comments.cancel')}</Button>
                      </div>
                    </div>
                  ) : (
                    <p dir="auto" className="mt-1 whitespace-pre-line break-words text-start leading-relaxed text-forest-900">{c.body}</p>
                  )}

                  {!isEditing && (own || isAdmin) && (
                    <div className="mt-2 flex flex-wrap gap-4">
                      {own && <button type="button" className={small} disabled={busy} onClick={() => setEditing({ id: c.id, body: c.body })}><Pencil className="h-3.5 w-3.5" aria-hidden /> {t('comments.edit')}</button>}
                      {isAdmin && (
                        <button type="button" className={small} disabled={busy} onClick={() => toggleHidden(c)}>
                          {c.is_hidden ? <Eye className="h-3.5 w-3.5" aria-hidden /> : <EyeOff className="h-3.5 w-3.5" aria-hidden />} {c.is_hidden ? t('comments.unhide') : t('comments.hide')}
                        </button>
                      )}
                      <button type="button" className={`${small} hover:!text-danger`} disabled={busy} onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('comments.delete')}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

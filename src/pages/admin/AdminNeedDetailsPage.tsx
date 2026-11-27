import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, FileQuestion, Loader2, MapPin, Shapes, TriangleAlert, UserRound, type LucideIcon } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import StatusPanel from '../../components/admin/StatusPanel';
import CommentsSection from '../../components/needs/CommentsSection';
import NeedImage from '../../components/needs/NeedImage';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import { useLocalized } from '../../hooks/useLocalized';
import { updateNeedReview, type ReviewStatus } from '../../services/adminService';
import { fetchAuthorName, fetchNeedById } from '../../services/needsService';
import type { CategorySlug, Need } from '../../types';
import { categoryIcons } from '../../utils/categoryIcons';
import { errorDetail, errorKey } from '../../utils/errors';
import { categoryName, formatDate } from '../../utils/format';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DetailsState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; detail: string }
  | { status: 'done'; need: Need; author: string | null };

type Notice = { type: 'success' | 'error'; text: string; detail?: string };

export default function AdminNeedDetailsPage() {
  const { t } = useTranslation('admin');
  const { t: tn } = useTranslation('needs');
  const { t: tc } = useTranslation();
  const { id = '' } = useParams();
  const { lang } = useLocalized();
  const [state, setState] = useState<DetailsState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!UUID.test(id)) {
      setState({ status: 'notFound' });
      return;
    }
    let active = true;
    (async () => {
      try {
        const need = await fetchNeedById(id); // an admin may read needs in every status (RLS)
        if (!need) {
          if (active) setState({ status: 'notFound' });
          return;
        }
        const author = await fetchAuthorName(need.created_by);
        if (active) setState({ status: 'done', need, author });
      } catch (err: unknown) {
        console.error('[Community Pulse] Failed to load need for admin:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      }
    })();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  async function saveReview(need: Need, changes: { status?: ReviewStatus; adminNote?: string | null }) {
    setBusy(true);
    setNotice(null);
    try {
      await updateNeedReview(id, changes);
      const vars = { title: need.title, status: changes.status ? tc(`status.${changes.status}`) : '' };
      let key = 'notice.noteSaved';
      if (changes.status) key = changes.adminNote !== undefined ? 'notice.statusAndNoteUpdated' : 'notice.statusUpdated';
      else if (changes.adminNote === null) key = 'notice.noteCleared';
      setNotice({ type: 'success', text: t(key, vars) });
      setReloadKey((k) => k + 1); // reload to show the saved status and note
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to save the review:', err);
      setNotice({ type: 'error', text: tn(errorKey(err)), detail: errorDetail(err) });
    } finally {
      setBusy(false);
    }
  }

  const backLink = (
    <Link to="/admin/needs" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700">
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('details.back')}
    </Link>
  );

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-3 text-forest-800/70" role="status">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('details.loading')}
      </div>
    );
  }

  if (state.status === 'notFound' || state.status === 'error') {
    return (
      <div>
        <div className="mb-6">{backLink}</div>
        {state.status === 'notFound' ? (
          <StateMessage icon={FileQuestion} title={t('details.notFound.title')} text={t('details.notFound.text')} action={<Button to="/admin/needs" variant="outline">{t('details.back')}</Button>} />
        ) : (
          <StateMessage
            tone="error"
            icon={TriangleAlert}
            title={t('details.error.title')}
            text={t('details.error.text')}
            detail={state.detail}
            action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('dashboard.error.retry')}</Button>}
          />
        )}
      </div>
    );
  }

  const { need, author } = state;
  const Icon = (need.categories && categoryIcons[need.categories.slug as CategorySlug]) || Shapes;
  const governorate = tn(`governorates.${need.governorate}`, { defaultValue: need.governorate });

  const meta: { label: string; value: string; icon: LucideIcon }[] = [
    { label: t('details.category'), value: need.categories ? categoryName(need.categories, lang) : tn('card.noCategory'), icon: Icon },
    { label: t('details.governorate'), value: governorate, icon: MapPin },
    { label: t('details.city'), value: need.city, icon: MapPin },
    { label: t('details.author'), value: author ?? t('details.anonymous'), icon: UserRound },
    { label: t('details.date'), value: formatDate(need.created_at, lang), icon: Calendar },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">{backLink}</div>

      {notice && (
        <div className="mb-5">
          <Alert variant={notice.type}>
            {notice.text}
            {notice.type === 'error' && notice.detail && import.meta.env.DEV && <span dir="ltr" className="mt-1 block text-start font-mono text-xs">{notice.detail}</span>}
          </Alert>
        </div>
      )}

      <article className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
        <NeedImage path={need.image_path} alt={need.title} className="mb-6 h-56 w-full rounded-xl sm:h-80" />
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={need.status} />
          <span className="text-sm text-forest-800/60">{t('details.status')}: {tc(`status.${need.status}`)}</span>
        </div>
        <h2 dir="auto" className="mt-4 text-start text-2xl font-extrabold leading-snug text-forest-900 sm:text-3xl">{need.title}</h2>

        <h3 className="mt-8 text-sm font-bold uppercase tracking-wide text-forest-800/60">{t('details.description')}</h3>
        <p dir="auto" className="mt-2 whitespace-pre-line break-words text-start leading-loose text-forest-900">{need.description}</p>

        <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-forest-800/10 pt-6 sm:grid-cols-2">
          {meta.map(({ label, value, icon: MetaIcon }) => (
            <div key={label} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-100 text-forest-700"><MetaIcon className="h-4 w-4" aria-hidden /></span>
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-forest-800/60">{label}</dt>
                <dd dir="auto" className="break-words text-start font-semibold text-forest-900">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="mt-8 rounded-xl border border-forest-800/10 bg-cream-50 p-5">
          <h3 className="font-bold text-forest-900">{t('details.moderation')}</h3>
          <p className="mt-1 text-sm text-forest-800/70">{t('details.moderationText')}</p>
          {/* key: after a save the page reloads the need and the form restarts from the saved status and note */}
          <StatusPanel
            key={`${need.status}|${need.admin_note ?? ''}`}
            currentStatus={need.status}
            currentNote={need.admin_note ?? null}
            busy={busy}
            onSave={(changes) => saveReview(need, changes)}
          />
        </div>
      </article>

      {/* Admins can hide/unhide or delete any comment here (enforced by the database) */}
      <CommentsSection needId={need.id} status={need.status} />
    </div>
  );
}

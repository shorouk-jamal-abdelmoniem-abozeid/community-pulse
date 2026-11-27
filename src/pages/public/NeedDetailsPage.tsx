import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, DatabaseZap, FileQuestion, Loader2, MapPin, Shapes, TriangleAlert, UserRound, type LucideIcon } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CommentsSection from '../../components/needs/CommentsSection';
import NeedImage from '../../components/needs/NeedImage';
import OwnerNeedActions from '../../components/needs/OwnerNeedActions';
import VoteButton from '../../components/needs/VoteButton';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useLocalized } from '../../hooks/useLocalized';
import { fetchAuthorName, fetchNeedById } from '../../services/needsService';
import type { CategorySlug, Need } from '../../types';
import { categoryIcons } from '../../utils/categoryIcons';
import { errorDetail } from '../../utils/errors';
import { categoryName, formatDate } from '../../utils/format';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DetailsState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; detail: string }
  | { status: 'done'; need: Need; author: string | null };

export default function NeedDetailsPage() {
  const { t } = useTranslation('needs');
  const { id = '' } = useParams();
  const { configured, user } = useAuth();
  const { lang } = useLocalized();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<DetailsState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  // The edit page sends the user back here with { notice: 'updated' }. Show it once, then clear it from the history entry
  // so that a page refresh does not show it again.
  const [updated, setUpdated] = useState((location.state as { notice?: string } | null)?.notice === 'updated');
  useEffect(() => {
    if ((location.state as { notice?: string } | null)?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!configured) return;
    if (!UUID.test(id)) {
      setState({ status: 'notFound' }); // avoids sending an invalid uuid to the database
      return;
    }
    let active = true;
    setState({ status: 'loading' });
    (async () => {
      try {
        const need = await fetchNeedById(id);
        if (!need) {
          if (active) setState({ status: 'notFound' });
          return;
        }
        const author = await fetchAuthorName(need.created_by);
        if (active) setState({ status: 'done', need, author });
      } catch (err: unknown) {
        console.error('[Community Pulse] Failed to load need:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      }
    })();
    return () => {
      active = false;
    };
  }, [configured, id, reloadKey]);

  const backLink = (
    <Link to="/needs" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700">
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('details.back')}
    </Link>
  );

  if (!configured) {
    return (
      <Container className="py-12">
        <StateMessage icon={DatabaseZap} title={t('setup.title')} text={t('setup.text')} />
      </Container>
    );
  }

  if (state.status === 'loading') {
    return (
      <Container className="flex min-h-[50vh] items-center justify-center gap-3 text-forest-800/70">
        <span role="status" className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('details.loading')}</span>
      </Container>
    );
  }

  if (state.status === 'notFound' || state.status === 'error') {
    return (
      <Container className="max-w-3xl py-12 sm:py-16">
        <div className="mb-6">{backLink}</div>
        {state.status === 'notFound' ? (
          <StateMessage icon={FileQuestion} title={t('details.notFound.title')} text={t('details.notFound.text')} action={<Button to="/needs" variant="outline">{t('details.back')}</Button>} />
        ) : (
          <StateMessage
            tone="error"
            icon={TriangleAlert}
            title={t('details.error.title')}
            text={t('details.error.text')}
            detail={state.detail}
            action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('list.error.retry')}</Button>}
          />
        )}
      </Container>
    );
  }

  const { need, author } = state;
  const Icon = (need.categories && categoryIcons[need.categories.slug as CategorySlug]) || Shapes;
  const isOwner = user?.id === need.created_by;
  // User-visible note from the moderators. For the author of a rejected need it appears inside the rejected notice.
  const note = need.admin_note?.trim() || null;
  const noteInOwnerNotice = isOwner && need.status === 'rejected';
  const noteBlock = note && (
    <>
      <span className="block font-bold">{t('details.moderatorNote')}</span>
      <span dir="auto" className="mt-1 block whitespace-pre-line break-words text-start font-medium">{note}</span>
    </>
  );
  const governorate = t(`governorates.${need.governorate}`, { defaultValue: need.governorate });

  const meta: { label: string; value: string; icon: LucideIcon }[] = [
    { label: t('details.category'), value: need.categories ? categoryName(need.categories, lang) : t('card.noCategory'), icon: Icon },
    { label: t('details.governorate'), value: governorate, icon: MapPin },
    { label: t('details.city'), value: need.city, icon: MapPin },
    { label: t('details.author'), value: author ?? t('details.anonymous'), icon: UserRound },
    { label: t('details.date'), value: formatDate(need.created_at, lang), icon: Calendar },
  ];

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="mb-6">{backLink}</div>

      {updated && <div className="mb-5"><Alert variant="success">{t('details.updated')}</Alert></div>}
      {/* Only the owner can open a need that is not public yet (RLS), so tell them why they see it */}
      {isOwner && need.status === 'pending' && <div className="mb-5"><Alert variant="info">{t('details.ownerPending')}</Alert></div>}
      {noteInOwnerNotice && (
        <div className="mb-5">
          <Alert variant="error">
            {t('details.ownerRejected')}
            {noteBlock && <span className="mt-3 block">{noteBlock}</span>}
          </Alert>
        </div>
      )}

      <article className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
        <NeedImage path={need.image_path} alt={need.title} className="mb-6 h-56 w-full rounded-xl sm:h-80" />
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={need.status} />
          {need.categories && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700">
              <Icon className="h-4 w-4" aria-hidden /> {categoryName(need.categories, lang)}
            </span>
          )}
        </div>

        <h1 dir="auto" className="mt-4 text-start text-2xl font-extrabold leading-snug text-forest-900 sm:text-3xl">{need.title}</h1>

        <div className="mt-6"><VoteButton needId={need.id} status={need.status} initialCount={need.votes_count} /></div>

        {/* Owner of a pending need only (the component renders nothing otherwise) */}
        <div className="mt-5 empty:hidden">
          <OwnerNeedActions need={need} onDeleted={() => navigate('/dashboard?tab=needs', { replace: true, state: { notice: 'deleted' } })} />
        </div>

        <h2 className="mt-8 text-sm font-bold uppercase tracking-wide text-forest-800/60">{t('details.description')}</h2>
        <p dir="auto" className="mt-2 whitespace-pre-line break-words text-start leading-loose text-forest-900">{need.description}</p>

        {noteBlock && !noteInOwnerNotice && <div className="mt-6"><Alert variant="info">{noteBlock}</Alert></div>}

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
      </article>

      <CommentsSection needId={need.id} status={need.status} />
    </Container>
  );
}

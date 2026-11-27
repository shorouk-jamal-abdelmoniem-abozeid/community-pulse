import { useEffect, useState } from 'react';
import { ArrowLeft, FileQuestion, Loader2, UserRound } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import InitiativeMeta from '../../components/initiatives/InitiativeMeta';
import NeedImage from '../../components/needs/NeedImage';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import {
  INITIATIVE_IMAGE_BUCKET, fetchInitiative, fetchParticipantCount, hasJoined, joinInitiative, leaveInitiative,
} from '../../services/initiativesService';
import type { Initiative } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function InitiativeDetailsPage() {
  const { t } = useTranslation('community');
  const { t: tn } = useTranslation('needs');
  const { id = '' } = useParams();
  const { configured, user } = useAuth();
  const userId = user?.id;
  const [initiative, setInitiative] = useState<Initiative | null | undefined>(undefined); // undefined = loading
  const [count, setCount] = useState(0);
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    if (!UUID.test(id)) return setInitiative(null);
    let active = true;
    (async () => {
      try {
        const found = await fetchInitiative(id);
        if (!active) return;
        setInitiative(found);
        if (!found) return;
        setCount(await fetchParticipantCount(id));
        if (userId) setJoined(await hasJoined(id, userId));
        else setJoined(false);
      } catch (err: unknown) {
        console.error('[Community Pulse] Failed to load initiative:', err);
        if (active) setError(`${t('loadError')}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
      }
    })();
    return () => {
      active = false;
    };
  }, [configured, id, userId, t]);

  async function toggle() {
    if (!userId || !initiative || busy) return;
    const next = !joined;
    setBusy(true);
    setError(null);
    try {
      await (next ? joinInitiative(initiative.id, userId) : leaveInitiative(initiative.id, userId));
      setJoined(next);
      setCount(await fetchParticipantCount(initiative.id)); // real number from the database
    } catch (err: unknown) {
      console.error('[Community Pulse] Join/leave failed:', err);
      setError(`${tn(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  const back = <Link to="/initiatives" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700"><ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('initiatives.back')}</Link>;

  if (!configured) return <Container className="py-12"><StateMessage icon={FileQuestion} title={t('initiatives.title')} text={t('setup')} /></Container>;
  if (initiative === undefined) {
    return <Container className="flex min-h-[40vh] items-center justify-center text-forest-800/70">{error ? <Alert variant="error">{error}</Alert> : <span role="status" className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</span>}</Container>;
  }
  if (initiative === null) return <Container className="max-w-3xl py-12"><div className="mb-6">{back}</div><StateMessage icon={FileQuestion} title={t('initiatives.notFound.title')} text={t('initiatives.notFound.text')} /></Container>;

  const open = initiative.status === 'planned' || initiative.status === 'active'; // same rule as the database policy
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="mb-6">{back}</div>
      <article className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
        <NeedImage path={initiative.image_path} bucket={INITIATIVE_IMAGE_BUCKET} alt={initiative.title} className="mb-6 h-56 w-full rounded-xl sm:h-80" />
        <StatusBadge status={initiative.status} />
        <h1 dir="auto" className="mt-4 text-start text-2xl font-extrabold leading-snug text-forest-900 sm:text-3xl">{initiative.title}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700"><UserRound className="h-4 w-4" aria-hidden /> {t('initiatives.organizer')}: <span dir="auto">{initiative.organizer}</span></p>
        <p dir="auto" className="mt-5 whitespace-pre-line break-words text-start leading-loose text-forest-900">{initiative.description}</p>
        <div className="mt-6 border-t border-forest-800/10 pt-5"><InitiativeMeta initiative={initiative} participants={count} /></div>

        {error && <div className="mt-5"><Alert variant="error">{error}</Alert></div>}
        <div className="mt-6">
          {user ? (
            joined ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-forest-700">{t('initiatives.joined')}</span>
                <Button variant="outline" onClick={toggle} disabled={busy}>{t('initiatives.leave')}</Button>
              </div>
            ) : open ? (
              <Button onClick={toggle} disabled={busy}>{t('initiatives.join')}</Button>
            ) : (
              <p className="text-sm text-forest-800/65">{t('initiatives.closedNote')}</p>
            )
          ) : open ? (
            <Link to="/login" state={{ from: `/initiatives/${initiative.id}` }} className="inline-flex h-10 items-center rounded-xl border border-forest-800/25 px-4 text-sm font-semibold text-forest-800 hover:bg-forest-800/5">{t('initiatives.loginToJoin')}</Link>
          ) : (
            <p className="text-sm text-forest-800/65">{t('initiatives.closedNote')}</p>
          )}
        </div>
      </article>
    </Container>
  );
}

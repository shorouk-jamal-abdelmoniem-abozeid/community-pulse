import { useEffect, useState } from 'react';
import { Loader2, Sprout, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import InitiativeMeta from '../../components/initiatives/InitiativeMeta';
import NeedImage from '../../components/needs/NeedImage';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { INITIATIVE_IMAGE_BUCKET, fetchInitiatives, fetchParticipantCounts } from '../../services/initiativesService';
import type { Initiative } from '../../types';
import { errorDetail } from '../../utils/errors';

export default function InitiativesPage() {
  const { t } = useTranslation('community');
  const { configured } = useAuth();
  const [data, setData] = useState<{ items: Initiative[]; counts: Map<string, number> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    setError(null);
    Promise.all([fetchInitiatives(), fetchParticipantCounts()])
      .then(([items, counts]) => active && setData({ items, counts }))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load initiatives:', err);
        if (active) setError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [configured, reloadKey]);

  let content;
  if (!configured) content = <StateMessage icon={Sprout} title={t('initiatives.title')} text={t('setup')} />;
  else if (error !== null) content = <StateMessage tone="error" icon={TriangleAlert} title={t('loadError')} detail={error} action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('retry')}</Button>} />;
  else if (!data) content = <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
  else if (data.items.length === 0) content = <StateMessage icon={Sprout} title={t('initiatives.empty.title')} text={t('initiatives.empty.text')} />;
  else {
    content = (
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((i) => (
          <li key={i.id}>
            <Link to={`/initiatives/${i.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest-800/10 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-sage-400">
              <NeedImage path={i.image_path} bucket={INITIATIVE_IMAGE_BUCKET} alt="" className="h-40 w-full" />
              <div className="flex flex-1 flex-col p-6">
                <StatusBadge status={i.status} />
                <h2 dir="auto" className="mt-3 line-clamp-2 text-start text-lg font-bold text-forest-900 group-hover:text-forest-700">{i.title}</h2>
                <p dir="auto" className="mt-2 line-clamp-3 text-start text-sm text-forest-800/70">{i.description}</p>
                <div className="mt-auto pt-4"><InitiativeMeta initiative={i} participants={data.counts.get(i.id) ?? 0} /></div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('initiatives.title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('initiatives.subtitle')}</p>
      <div className="mt-8">{content}</div>
    </Container>
  );
}

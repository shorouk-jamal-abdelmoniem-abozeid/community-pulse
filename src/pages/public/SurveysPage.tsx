import { useEffect, useState } from 'react';
import { ClipboardList, Loader2, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { useLocalized } from '../../hooks/useLocalized';
import { fetchSurveys, isSurveyClosed } from '../../services/surveysService';
import type { Survey } from '../../types';
import { errorDetail } from '../../utils/errors';
import { formatDate } from '../../utils/format';

export default function SurveysPage() {
  const { t } = useTranslation('community');
  const { configured } = useAuth();
  const { lang } = useLocalized();
  const [surveys, setSurveys] = useState<Survey[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    setError(null);
    fetchSurveys()
      .then((rows) => active && setSurveys(rows))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load surveys:', err);
        if (active) setError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [configured, reloadKey]);

  let content;
  if (!configured) content = <StateMessage icon={ClipboardList} title={t('surveys.title')} text={t('setup')} />;
  else if (error !== null) content = <StateMessage tone="error" icon={TriangleAlert} title={t('loadError')} detail={error} action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('retry')}</Button>} />;
  else if (!surveys) content = <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
  else if (surveys.length === 0) content = <StateMessage icon={ClipboardList} title={t('surveys.empty.title')} text={t('surveys.empty.text')} />;
  else {
    content = (
      <ul className="grid gap-5 md:grid-cols-2">
        {surveys.map((s) => {
          const closed = isSurveyClosed(s);
          return (
            <li key={s.id} className="flex flex-col rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card">
              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${closed ? 'bg-cream-200 text-forest-800' : 'bg-accent-100 text-accent-700'}`}>{closed ? t('surveys.closed') : t('surveys.open')}</span>
              <h2 dir="auto" className="mt-3 text-start text-lg font-bold text-forest-900">{s.title}</h2>
              {s.description && <p dir="auto" className="mt-2 line-clamp-3 text-start text-sm text-forest-800/70">{s.description}</p>}
              <p className="mt-3 text-sm text-forest-800/65">{s.ends_at ? t('surveys.closesOn', { date: formatDate(s.ends_at, lang) }) : t('surveys.noEnd')}</p>
              <Link to={`/surveys/${s.id}`} className="mt-4 text-sm font-bold text-forest-800 hover:text-accent-700">{t('view')}</Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('surveys.title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('surveys.subtitle')}</p>
      <div className="mt-8">{content}</div>
    </Container>
  );
}

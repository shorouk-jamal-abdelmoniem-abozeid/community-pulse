import { useEffect, useState } from 'react';
import { BarChart3, Loader2, MessageSquare, ThumbsUp, TriangleAlert, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BarList from '../../components/reports/BarList';
import TrendChart from '../../components/reports/TrendChart';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { fetchReports, type ReportsData } from '../../services/reportsService';
import { cn } from '../../utils/cn';
import { errorDetail } from '../../utils/errors';

const RANGES = [7, 30, 90] as const;

/** /reports: public statistics (admins also see pending/rejected needs; the database decides, see migration 010). */
export default function ReportsPage() {
  const { t } = useTranslation('reports');
  const { t: tc } = useTranslation();
  const { t: tn } = useTranslation('needs');
  const { configured } = useAuth();
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<ReportsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    setError(null);
    fetchReports(days)
      .then((d) => active && setData(d))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load reports:', err);
        if (active) setError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [configured, days, reloadKey]);

  let content;
  if (!configured) content = <StateMessage icon={BarChart3} title={t('title')} text={t('setup')} />;
  else if (error !== null) content = <StateMessage tone="error" icon={TriangleAlert} title={t('error.title')} text={t('error.text')} detail={error} action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('error.retry')}</Button>} />;
  else if (!data) content = <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
  else if (data.totals.needs === 0) content = <StateMessage icon={BarChart3} title={t('empty.title')} text={t('empty.text')} />;
  else {
    const cards = [
      { label: t('totals.needs'), value: data.totals.needs, icon: FileText },
      { label: t('totals.votes'), value: data.totals.votes, icon: ThumbsUp },
      { label: t('totals.comments'), value: data.totals.comments, icon: MessageSquare },
    ];
    const trendTotal = data.votes_by_day.reduce((sum, p) => sum + p.count, 0);
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-4 rounded-2xl border border-forest-800/10 bg-white p-5 shadow-card">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Icon className="h-5 w-5" aria-hidden /></span>
              <div><p className="text-sm font-semibold text-forest-800/65">{label}</p><p className="text-2xl font-extrabold text-forest-900">{value.toLocaleString()}</p></div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <BarList title={t('byStatus')} items={data.by_status} label={(k) => tc(`status.${k}`, { defaultValue: k })} />
          <BarList title={t('byCategory')} items={data.by_category} label={(k) => tc(`categories.${k}`, { defaultValue: k })} />
        </div>
        <BarList title={t('byGovernorate')} items={data.by_governorate} limit={10} label={(k) => tn(`governorates.${k}`, { defaultValue: k })} />

        <section className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card" aria-labelledby="trend-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="trend-title" className="text-lg font-extrabold text-forest-900">{t('trend.title')}</h2>
            <div className="flex gap-1" role="group" aria-label={t('trend.range')}>
              {RANGES.map((r) => (
                <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)}
                  className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors', days === r ? 'bg-forest-800 text-cream-50' : 'text-forest-800/75 hover:bg-forest-800/5')}>
                  {t('trend.days', { count: r })}
                </button>
              ))}
            </div>
          </div>
          {trendTotal === 0 ? <p className="mt-4 text-sm text-forest-800/65">{t('trend.none')}</p> : <div className="mt-4"><TrendChart points={data.votes_by_day} /></div>}
        </section>

        <section className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card" aria-labelledby="top-title">
          <h2 id="top-title" className="text-lg font-extrabold text-forest-900">{t('top.title')}</h2>
          {data.top_needs.length === 0 ? (
            <p className="mt-4 text-sm text-forest-800/65">{t('top.none')}</p>
          ) : (
            <ol className="mt-4 divide-y divide-forest-800/10">
              {data.top_needs.map((n, i) => (
                <li key={n.id} className="flex items-center justify-between gap-4 py-3">
                  <Link to={`/needs/${n.id}`} dir="auto" className="min-w-0 break-words text-start font-semibold text-forest-900 hover:text-accent-700">{i + 1}. {n.title}</Link>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm text-forest-800/70"><ThumbsUp className="h-4 w-4 text-accent-700" aria-hidden /> {tn('vote.count', { count: n.votes })}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('title')}</h1>
      <p className="mt-2 max-w-2xl text-forest-800/70">{t('subtitle')}</p>
      <div className="mt-8">{content}</div>
    </Container>
  );
}

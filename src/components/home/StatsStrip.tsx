import { useTranslation } from 'react-i18next';
import type { Slice } from '../../hooks/useHomeData';
import type { ReportsData } from '../../services/reportsService';
import Container from '../ui/Container';

/** Real platform numbers from the reports function. Hidden when they cannot be loaded: never shows placeholders as facts. */
export default function StatsStrip({ stats }: { stats: Slice<ReportsData> }) {
  const { t, i18n } = useTranslation('home');
  if (stats.status === 'error') return null;

  const fmt = new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'ar-EG');
  const d = stats.data;
  const values = {
    needs: d?.totals.needs,
    supporters: d?.totals.votes,
    resolved: d?.by_status.find((s) => s.key === 'resolved')?.count ?? (d ? 0 : undefined),
    governorates: d?.by_governorate.length,
  };

  return (
    <section className="bg-forest-800 text-cream-50" aria-label={t('stats.label')}>
      <Container className="py-10">
        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {(Object.keys(values) as (keyof typeof values)[]).map((k) => {
            const value = values[k];
            return (
              <div key={k} className="border-s-2 border-accent-500 ps-4">
                <dd className="text-3xl font-extrabold sm:text-4xl">
                  {value === undefined ? <span className="inline-block h-9 w-16 animate-pulse rounded bg-white/15" aria-hidden /> : fmt.format(value)}
                </dd>
                <dt className="mt-1 text-sm text-cream-100/75">{t(`stats.${k}`)}</dt>
              </div>
            );
          })}
        </dl>
        <p className="mt-6 text-xs text-cream-100/60">{t('stats.note')}</p>
      </Container>
    </section>
  );
}

import { ArrowRight, ClipboardList, MapPin, Sprout } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Slice } from '../../hooks/useHomeData';
import type { Initiative, Survey } from '../../types';
import { formatDate } from '../../utils/format';
import { useLocalized } from '../../hooks/useLocalized';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import StatusBadge from '../ui/StatusBadge';

function ViewAll({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-bold text-forest-800 hover:text-accent-700">
      {label} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
    </Link>
  );
}

/** Loading / unavailable / empty / list wrapper shared by both columns. */
function Column<T>({ slice, empty, children }: { slice: Slice<T[]>; empty: string; children: (items: T[]) => ReactNode }) {
  const { t } = useTranslation('home');
  if (slice.status === 'loading') return <div className="h-24 animate-pulse rounded-2xl bg-sage-100" aria-hidden />;
  const message = slice.status === 'error' ? t('unavailable') : !slice.data?.length ? empty : null;
  if (message || !slice.data) return <p className="rounded-2xl border border-dashed border-forest-800/20 bg-white/60 p-6 text-sm text-forest-800/70">{message}</p>;
  return <ul className="space-y-4">{children(slice.data)}</ul>;
}

/** Real published initiatives and open surveys (only planned/active initiatives and surveys that are still open). */
export default function FeaturedSections({ initiatives, surveys }: { initiatives: Slice<Initiative[]>; surveys: Slice<Survey[]> }) {
  const { t } = useTranslation('home');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  const sep = lang === 'ar' ? '، ' : ', ';
  return (
    <section className="bg-cream-200/60 py-20">
      <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading title={t('initiatives.title')} subtitle={t('initiatives.subtitle')} action={<ViewAll to="/initiatives" label={t('initiatives.viewAll')} />} />
          <Column slice={initiatives} empty={t('initiatives.empty')}>
            {(items) => items.map((i) => {
              const place = [i.governorate ? tn(`governorates.${i.governorate}`, { defaultValue: i.governorate }) : null, i.city].filter(Boolean).join(sep);
              return (
                <li key={i.id}>
                  <Link to={`/initiatives/${i.id}`} className="flex gap-4 rounded-2xl border border-forest-800/10 bg-white p-5 transition-colors hover:border-sage-400">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Sprout className="h-6 w-6" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 dir="auto" className="text-start font-bold text-forest-900">{i.title}</h3>
                        <StatusBadge status={i.status} />
                      </div>
                      <p dir="auto" className="mt-1 text-start text-sm text-forest-800/65">{t('initiatives.organizer')}: {i.organizer}</p>
                      {place && <p className="mt-1 flex items-center gap-1 text-sm text-forest-800/65"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {place}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </Column>
        </div>

        <div>
          <SectionHeading title={t('surveys.title')} subtitle={t('surveys.subtitle')} action={<ViewAll to="/surveys" label={t('surveys.viewAll')} />} />
          <Column slice={surveys} empty={t('surveys.empty')}>
            {(items) => items.map((s) => (
              <li key={s.id} className="flex items-center gap-4 rounded-2xl border border-forest-800/10 bg-white p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-100 text-accent-700"><ClipboardList className="h-6 w-6" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <h3 dir="auto" className="text-start font-bold text-forest-900">{s.title}</h3>
                  <p className="mt-1 text-sm text-forest-800/65">{s.ends_at ? t('surveys.closesOn', { date: formatDate(s.ends_at, lang) }) : t('surveys.noEnd')}</p>
                </div>
                <Link to={`/surveys/${s.id}`} className="shrink-0 text-sm font-bold text-forest-800 hover:text-accent-700">{t('surveys.participate')}</Link>
              </li>
            ))}
          </Column>
        </div>
      </Container>
    </section>
  );
}

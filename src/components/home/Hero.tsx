import { ArrowRight, Check, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { categoryIcons } from '../../utils/categoryIcons';
import Button from '../ui/Button';
import Container from '../ui/Container';
import DemoBadge from '../ui/DemoBadge';
import StatusBadge from '../ui/StatusBadge';

const lifecycle = ['approved', 'under_review', 'in_progress', 'resolved'] as const;

export default function Hero() {
  const { t } = useTranslation('home');
  const { t: tc } = useTranslation();
  const { user } = useAuth();
  const Icon = categoryIcons.infrastructure;

  return (
    <section className="relative overflow-hidden">
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-sage-300/60 rtl:-scale-x-100" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden>
        <path className="animate-pulse-line" strokeDasharray="600" d="M0 100h380l40-70 70 120 50-90 50 40h610" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <Container className="relative grid items-center gap-12 py-14 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-sage-100 px-3 py-1 text-sm font-semibold text-forest-700">
            <span className="h-2 w-2 rounded-full bg-accent-500" aria-hidden /> {t('hero.eyebrow')}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.3] text-forest-900 sm:text-5xl lg:text-6xl">{t('hero.title')}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-forest-800/75">{t('hero.subtitle')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button to="/submit" variant="accent" size="lg">{t('hero.ctaPrimary')}</Button>
            <Button to="/needs" variant="outline" size="lg">
              {t('hero.ctaSecondary')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Button>
          </div>
          {!user && <p className="mt-4 text-sm text-forest-800/65">{t('hero.accountHint')}</p>}
        </div>

        {/* Static illustration of a need's journey. It contains no figures and is labelled as an example. */}
        <div className="animate-fade-up [animation-delay:150ms]">
          <div className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-forest-800/60">{t('hero.sampleLabel')}</span>
              <DemoBadge />
            </div>
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Icon className="h-6 w-6" aria-hidden /></span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-forest-900">{t('hero.example.title')}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-forest-800/65"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {t('hero.example.location')}</p>
                <p className="mt-1 text-xs text-forest-800/55">{tc('categories.infrastructure')}</p>
              </div>
            </div>
            <ol className="mt-5 space-y-3 border-t border-forest-800/10 pt-4">
              {lifecycle.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-sm">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${i < 2 ? 'bg-forest-800 text-cream-50' : 'bg-cream-200 text-forest-800/50'}`}>
                    {i < 2 ? <Check className="h-3.5 w-3.5" aria-hidden /> : <span className="text-xs font-bold">{i + 1}</span>}
                  </span>
                  <StatusBadge status={s} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}

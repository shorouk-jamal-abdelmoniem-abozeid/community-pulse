import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import Container from '../ui/Container';

export default function CtaBand() {
  const { t } = useTranslation('home');
  const { user } = useAuth();
  return (
    <section className="py-20">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-forest-800 px-6 py-14 text-center text-cream-50 sm:px-12">
          <svg className="pointer-events-none absolute inset-x-0 top-1/2 h-24 w-full -translate-y-1/2 text-white/10" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden>
            <path d="M0 55h430l30-45 50 85 40-60 30 20h590" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold leading-snug sm:text-4xl">{t('cta.title')}</h2>
            <p className="mt-4 text-cream-100/80">{t('cta.text')}</p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Button to="/submit" variant="accent" size="lg">{t('cta.primary')}</Button>
              <Button to="/needs" variant="light" size="lg">
                {t('cta.secondary')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </Button>
            </div>
            {!user && (
              <p className="mt-5 text-sm text-cream-100/75">
                {t('cta.noAccount')} <Link to="/register" className="font-bold text-cream-50 underline underline-offset-4 hover:text-accent-400">{t('cta.register')}</Link>
              </p>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

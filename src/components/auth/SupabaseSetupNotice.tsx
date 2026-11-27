import { DatabaseZap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';

/** Shown instead of auth pages when the VITE_SUPABASE_* variables are missing. */
export default function SupabaseSetupNotice() {
  const { t } = useTranslation('auth');
  return (
    <Container className="flex justify-center py-12 sm:py-16">
      <div className="w-full max-w-lg rounded-2xl border border-accent-700/30 bg-accent-100/50 p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-700"><DatabaseZap className="h-6 w-6" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-extrabold text-forest-900">{t('setup.title')}</h1>
        <p className="mt-2 text-forest-800/75">{t('setup.text')}</p>
        <ol className="mt-5 list-decimal space-y-2 ps-5 text-sm text-forest-900">
          <li>{t('setup.step1')}</li>
          <li dir="ltr" className="text-start font-mono text-xs leading-6">VITE_SUPABASE_URL=…<br />VITE_SUPABASE_ANON_KEY=…</li>
          <li>{t('setup.step2')}</li>
        </ol>
      </div>
    </Container>
  );
}

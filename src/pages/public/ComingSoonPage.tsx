import { Hammer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';

/** Honest placeholder for routes whose real implementation is scheduled in a later stage. */
export default function ComingSoonPage() {
  const { t } = useTranslation();
  return (
    <Container className="flex min-h-[55vh] flex-col items-center justify-center py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sage-100 text-forest-700"><Hammer className="h-8 w-8" aria-hidden /></span>
      <span className="mt-5 rounded-full bg-accent-100 px-3 py-1 text-sm font-semibold text-accent-700">{t('comingSoon.badge')}</span>
      <h1 className="mt-4 text-3xl font-extrabold">{t('comingSoon.title')}</h1>
      <p className="mt-3 max-w-md text-forest-800/70">{t('comingSoon.body')}</p>
      <Button to="/" className="mt-8">{t('comingSoon.back')}</Button>
    </Container>
  );
}

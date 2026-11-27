import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Container className="flex min-h-[55vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-7xl font-extrabold text-sage-300">404</p>
      <h1 className="mt-4 text-3xl font-extrabold">{t('notFound.title')}</h1>
      <p className="mt-3 max-w-md text-forest-800/70">{t('notFound.body')}</p>
      <Button to="/" className="mt-8">{t('notFound.back')}</Button>
    </Container>
  );
}

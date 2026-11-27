import { ArrowRight, FileText, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Slice } from '../../hooks/useHomeData';
import type { Need } from '../../types';
import NeedCard, { NeedCardSkeleton } from '../needs/NeedCard';
import Button from '../ui/Button';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';
import StateMessage from '../ui/StateMessage';

/** The newest published needs, straight from the database (same query and card as the /needs page). */
export default function LatestNeeds({ needs }: { needs: Slice<Need[]> }) {
  const { t } = useTranslation('home');
  let content;
  if (needs.status === 'loading') {
    content = <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-hidden>{[0, 1, 2].map((i) => <li key={i}><NeedCardSkeleton /></li>)}</ul>;
  } else if (needs.status === 'error') {
    content = <StateMessage tone="error" icon={TriangleAlert} title={t('latest.error.title')} text={t('latest.error.text')} />;
  } else if (!needs.data?.length) {
    content = <StateMessage icon={FileText} title={t('latest.empty.title')} text={t('latest.empty.text')} action={<Button to="/submit" variant="accent">{t('hero.ctaPrimary')}</Button>} />;
  } else {
    content = <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{needs.data.map((n) => <li key={n.id}><NeedCard need={n} /></li>)}</ul>;
  }

  return (
    <section className="py-20">
      <Container>
        <SectionHeading
          title={t('latest.title')}
          subtitle={t('latest.subtitle')}
          action={
            <Link to="/needs" className="inline-flex items-center gap-1 text-sm font-bold text-forest-800 hover:text-accent-700">
              {t('latest.viewAll')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          }
        />
        {content}
      </Container>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Slice } from '../../hooks/useHomeData';
import type { ReportsData } from '../../services/reportsService';
import { categoryIcons, categorySlugs } from '../../utils/categoryIcons';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';

/** Category links are static; the per-category counts are real (reports function) and simply omitted if unavailable. */
export default function CategoriesGrid({ stats }: { stats: Slice<ReportsData> }) {
  const { t, i18n } = useTranslation('home');
  const { t: tc } = useTranslation();
  const fmt = new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'ar-EG');
  const counts = new Map(stats.data?.by_category.map((c) => [c.key, c.count] as const));
  return (
    <section className="bg-cream-200/60 py-20">
      <Container>
        <SectionHeading title={t('categories.title')} subtitle={t('categories.subtitle')} />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {categorySlugs.map((slug) => {
            const Icon = categoryIcons[slug];
            const count = stats.data ? counts.get(slug) ?? 0 : null;
            return (
              <li key={slug}>
                <Link to={`/needs?category=${slug}`} className="group flex h-full flex-col gap-4 rounded-2xl border border-forest-800/10 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sage-400 hover:shadow-card sm:p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-100 text-forest-700 transition-colors group-hover:bg-forest-800 group-hover:text-cream-50">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-bold text-forest-900">{tc(`categories.${slug}`)}</span>
                    {count !== null && <span className="mt-0.5 block text-sm text-forest-800/65">{t('categories.count', { n: fmt.format(count) })}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

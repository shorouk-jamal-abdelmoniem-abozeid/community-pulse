import { Calendar, MapPin, Shapes } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '../../hooks/useLocalized';
import type { CategorySlug, Need } from '../../types';
import { categoryIcons } from '../../utils/categoryIcons';
import { categoryName, formatDate } from '../../utils/format';
import StatusBadge from '../ui/StatusBadge';
import NeedImage from './NeedImage';

export default function NeedCard({ need }: { need: Need }) {
  const { t } = useTranslation('needs');
  const { lang } = useLocalized();
  const Icon = (need.categories && categoryIcons[need.categories.slug as CategorySlug]) || Shapes;
  const governorate = t(`governorates.${need.governorate}`, { defaultValue: need.governorate });

  return (
    <Link
      to={`/needs/${need.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest-800/10 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-sage-400"
    >
      <NeedImage path={need.image_path} alt="" className="h-40 w-full" />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-forest-700">
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{need.categories ? categoryName(need.categories, lang) : t('card.noCategory')}</span>
          </span>
          <StatusBadge status={need.status} />
        </div>

        {/* dir="auto": user content may be Arabic or English regardless of the interface language */}
        <h3 dir="auto" className="mt-4 line-clamp-2 text-start text-lg font-bold leading-snug text-forest-900 group-hover:text-forest-700">{need.title}</h3>
        <p dir="auto" className="mt-2 line-clamp-3 text-start text-sm leading-relaxed text-forest-800/70">{need.description}</p>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-5 text-sm text-forest-800/65">
          <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {governorate}{lang === 'ar' ? '، ' : ', '}{need.city}</span>
          <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4 shrink-0" aria-hidden /> {formatDate(need.created_at, lang)}</span>
        </div>
      </div>
    </Link>
  );
}

/** Placeholder shown while the list is loading. */
export function NeedCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-forest-800/10 bg-white" aria-hidden>
      <div className="h-40 bg-sage-100" />
      <div className="p-6">
        <div className="flex justify-between">
          <div className="h-4 w-24 rounded bg-sage-100" />
          <div className="h-6 w-16 rounded-full bg-sage-100" />
        </div>
        <div className="mt-5 h-5 w-4/5 rounded bg-sage-100" />
        <div className="mt-4 space-y-2">
          <div className="h-3 w-full rounded bg-cream-200" />
          <div className="h-3 w-full rounded bg-cream-200" />
          <div className="h-3 w-2/3 rounded bg-cream-200" />
        </div>
        <div className="mt-6 h-4 w-1/2 rounded bg-cream-200" />
      </div>
    </div>
  );
}

import { Calendar, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '../../hooks/useLocalized';
import type { Need } from '../../types';
import { categoryName, formatDate } from '../../utils/format';
import OwnerNeedActions from '../needs/OwnerNeedActions';
import StatusBadge from '../ui/StatusBadge';

/**
 * One need in a dashboard list: title (link to the details page), category, date, status and votes.
 * With `onDeleted` (the "My needs" tab only) the owner of a pending need also gets Edit / Delete.
 */
export default function NeedRow({ need, date, onDeleted }: { need: Need; date?: string; onDeleted?: () => void }) {
  const { t } = useTranslation('dashboard');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <Link to={`/needs/${need.id}`} dir="auto" className="block break-words text-start font-bold text-forest-900 hover:text-accent-700">{need.title}</Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-forest-800/65">
          <span>{need.categories ? categoryName(need.categories, lang) : tn('card.noCategory')}</span>
          <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" aria-hidden /> {formatDate(date ?? need.created_at, lang)}</span>
          <span className="inline-flex items-center gap-1"><ThumbsUp className="h-4 w-4 text-accent-700" aria-hidden /> {tn('vote.count', { count: need.votes_count })}</span>
        </p>
        {onDeleted && <div className="mt-2 empty:hidden"><OwnerNeedActions need={need} onDeleted={onDeleted} /></div>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge status={need.status} />
        <Link to={`/needs/${need.id}`} className="text-sm font-bold text-forest-800 hover:text-accent-700">{t('view')}</Link>
      </div>
    </li>
  );
}

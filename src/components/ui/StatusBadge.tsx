import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';

const tones: Record<string, string> = {
  pending: 'bg-accent-100 text-accent-700',
  rejected: 'bg-danger/10 text-danger',
  approved: 'bg-sage-100 text-forest-700',
  under_review: 'bg-cream-200 text-forest-800',
  in_progress: 'bg-accent-100 text-accent-700',
  resolved: 'bg-forest-800 text-cream-50',
  active: 'bg-accent-100 text-accent-700',
  planned: 'bg-cream-200 text-forest-800',
};

/** `status` must be a key under common:status. */
export default function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', tones[status] ?? 'bg-sage-100 text-forest-800')}>
      {t(`status.${status}`)}
    </span>
  );
}

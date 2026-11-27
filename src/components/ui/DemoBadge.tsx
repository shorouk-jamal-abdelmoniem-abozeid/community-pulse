import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Marks static, illustrative content so it is never mistaken for real data. */
export default function DemoBadge() {
  const { t } = useTranslation('home');
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-accent-700/50 bg-accent-100/60 px-2 py-0.5 text-xs font-semibold text-accent-700">
      <FlaskConical className="h-3 w-3" aria-hidden /> {t('hero.badge')}
    </span>
  );
}

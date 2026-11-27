import { Calendar, MapPin, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '../../hooks/useLocalized';
import type { Initiative } from '../../types';
import { formatDate } from '../../utils/format';

/** Location, date and participant count line shared by the initiative card and details page. */
export default function InitiativeMeta({ initiative, participants }: { initiative: Initiative; participants: number }) {
  const { t } = useTranslation('community');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  const place = [initiative.governorate ? tn(`governorates.${initiative.governorate}`, { defaultValue: initiative.governorate }) : null, initiative.city].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-forest-800/65">
      {place && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {place}</span>}
      <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4 shrink-0" aria-hidden /> {formatDate(initiative.created_at, lang)}</span>
      <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 shrink-0 text-accent-700" aria-hidden /> {t('initiatives.participants', { count: participants })}</span>
    </p>
  );
}

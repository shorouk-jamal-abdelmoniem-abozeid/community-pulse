import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Logo({ light = false }: { light?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label={t('brand')}>
      <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? '#FAF6EC' : '#1F3D2B'} />
        <path d="M4 17h6l3-8 5 15 3-7h7" fill="none" stroke="#E07B39" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-lg font-extrabold ${light ? 'text-cream-50' : 'text-forest-900'}`}>{t('brand')}</span>
    </Link>
  );
}

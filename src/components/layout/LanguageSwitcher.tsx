import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const next = i18n.language === 'en' ? 'ar' : 'en';
  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(next)}
      aria-label={t('language.switchLabel')}
      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-forest-800/20 px-3 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-800/5"
    >
      <Globe className="h-4 w-4" aria-hidden />
      {t('language.switchTo')}
    </button>
  );
}

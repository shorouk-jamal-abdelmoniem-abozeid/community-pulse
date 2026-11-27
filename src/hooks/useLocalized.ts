import { useTranslation } from 'react-i18next';
import type { Lang } from '../i18n';
import type { Bilingual } from '../types';

/** Returns the active language and a helper to pick the right side of a bilingual value. */
export function useLocalized() {
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language === 'en' ? 'en' : 'ar';
  return { lang, L: (v: Bilingual) => v[lang] };
}

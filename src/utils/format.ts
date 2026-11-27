import type { Lang } from '../i18n';
import type { Category } from '../types';

export function formatDate(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleDateString(lang === 'en' ? 'en-US' : 'ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** Category name in the active language (categories store both names in the database). */
export function categoryName(category: Category, lang: Lang): string {
  return lang === 'en' ? category.name_en : category.name_ar;
}

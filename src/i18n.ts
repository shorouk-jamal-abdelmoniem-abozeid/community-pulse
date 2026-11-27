import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import arCommon from './translations/ar/common.json';
import arAuth from './translations/ar/auth.json';
import arHome from './translations/ar/home.json';
import arNeeds from './translations/ar/needs.json';
import arAdmin from './translations/ar/admin.json';
import arCommunity from './translations/ar/community.json';
import arReports from './translations/ar/reports.json';
import arDashboard from './translations/ar/dashboard.json';
import arAbout from './translations/ar/about.json';
import arContact from './translations/ar/contact.json';
import enCommon from './translations/en/common.json';
import enAuth from './translations/en/auth.json';
import enHome from './translations/en/home.json';
import enNeeds from './translations/en/needs.json';
import enAdmin from './translations/en/admin.json';
import enCommunity from './translations/en/community.json';
import enReports from './translations/en/reports.json';
import enDashboard from './translations/en/dashboard.json';
import enAbout from './translations/en/about.json';
import enContact from './translations/en/contact.json';

export type Lang = 'ar' | 'en';
export const LANG_STORAGE_KEY = 'cp_lang';

function readSavedLang(): Lang {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'ar'; // Arabic is the default
  } catch {
    return 'ar';
  }
}

/** Sync <html lang/dir> and persist the choice. */
function applyLanguage(lng: string) {
  const lang: Lang = lng === 'en' ? 'en' : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'نبض المجتمع | Community Pulse' : 'Community Pulse | نبض المجتمع';
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* storage unavailable: ignore */
  }
}

const initial = readSavedLang();

i18n.use(initReactI18next).init({
  resources: {
    ar: { common: arCommon, home: arHome, auth: arAuth, needs: arNeeds, admin: arAdmin, dashboard: arDashboard, community: arCommunity, reports: arReports, about: arAbout, contact: arContact },
    en: { common: enCommon, home: enHome, auth: enAuth, needs: enNeeds, admin: enAdmin, dashboard: enDashboard, community: enCommunity, reports: enReports, about: enAbout, contact: enContact },
  },
  lng: initial,
  fallbackLng: 'ar',
  ns: ['common', 'home', 'auth', 'needs', 'admin', 'dashboard', 'community', 'reports', 'about', 'contact'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});

applyLanguage(initial);
i18n.on('languageChanged', applyLanguage);

export default i18n;

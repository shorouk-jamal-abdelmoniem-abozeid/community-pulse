import { useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import { useAuth } from '../../hooks/useAuth';

/** Read-only profile view (retrieval). Editing and the dashboard come in later stages. */
export default function ProfilePage() {
  const { t, i18n } = useTranslation('auth');
  const { user, profile, profileLoading, profileError, signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const locale = i18n.language === 'en' ? 'en-US' : 'ar-EG';

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  const name = profile?.full_name || user?.email || '';
  const rows: [string, string][] = profile
    ? [
        [t('profile.email'), user?.email ?? '—'],
        [t('profile.memberSince'), new Date(profile.created_at).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })],
        [t('profile.language'), t(`profile.languages.${profile.preferred_language}`)],
        [t('profile.role'), t(`profile.roles.${profile.role}`)],
      ]
    : [];

  return (
    <Container className="max-w-2xl py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-forest-900">{t('profile.title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('profile.subtitle')}</p>

      <div className="mt-8 rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
        {profileLoading ? (
          <p className="flex items-center gap-3 text-forest-800/70" role="status"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>
        ) : profileError ? (
          <Alert variant="error">
            {t('profile.loadFailed')}
            {/* Technical details are shown only while developing (npm run dev), never in production. */}
            {import.meta.env.DEV && <code dir="ltr" className="mt-2 block break-words text-xs font-normal">{profileError}</code>}
          </Alert>
        ) : !profile ? (
          <Alert variant="error">{t('profile.notFound')}</Alert>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-800 text-2xl font-extrabold uppercase text-cream-50" aria-hidden>
                {name.trim().charAt(0)}
              </span>
              <p className="text-xl font-bold text-forest-900">{name}</p>
            </div>
            <dl className="mt-6 divide-y divide-forest-800/10">
              {rows.map(([label, value]) => (
                <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
                  <dt className="text-sm font-semibold text-forest-800/65">{label}</dt>
                  <dd className="font-medium text-forest-900">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-forest-800/60">{t('profile.roleNote')}</p>
          </>
        )}
        <Button variant="outline" onClick={handleSignOut} className="mt-8">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden />}
          {t('profile.logout')}
        </Button>
      </div>
    </Container>
  );
}

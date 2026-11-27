import { Loader2, ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import Container from '../ui/Container';
import StateMessage from '../ui/StateMessage';
import SupabaseSetupNotice from './SupabaseSetupNotice';

/**
 * Layout route for /admin/*. Only a signed-in user whose profile role is 'admin' sees the child pages.
 * This is a convenience for the interface: the real protection is in the database (RLS policies + triggers),
 * so even if someone bypasses this check they still cannot read or change other people's needs.
 */
export default function AdminRoute() {
  const { t } = useTranslation('admin');
  const { configured, user, profile, loading, profileLoading } = useAuth();
  const location = useLocation();

  if (!configured) return <SupabaseSetupNotice />;
  if (loading || profileLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-forest-800/70" role="status">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (profile?.role !== 'admin') {
    return (
      <Container className="max-w-2xl py-12 sm:py-16">
        <StateMessage
          tone="error"
          icon={ShieldAlert}
          title={t('forbidden.title')}
          text={t('forbidden.text')}
          action={<Button to="/" variant="outline">{t('forbidden.home')}</Button>}
        />
      </Container>
    );
  }
  return <Outlet />;
}

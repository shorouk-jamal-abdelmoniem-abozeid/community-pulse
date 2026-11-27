import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import SupabaseSetupNotice from './SupabaseSetupNotice';

/** Layout route: renders child routes only for signed-in users; otherwise redirects to /login and remembers the target. */
export default function ProtectedRoute() {
  const { t } = useTranslation('auth');
  const { configured, user, loading } = useAuth();
  const location = useLocation();

  if (!configured) return <SupabaseSetupNotice />;
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-forest-800/70" role="status">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

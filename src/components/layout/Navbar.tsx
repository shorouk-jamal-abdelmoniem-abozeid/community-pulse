import { useEffect, useState } from 'react';
import { Bell, LogOut, Menu, UserRound, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUnreadNotifications } from '../../hooks/useUnreadNotifications';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { mainNav } from '../../utils/navigation';
import Button from '../ui/Button';
import Container from '../ui/Container';
import LanguageSwitcher from './LanguageSwitcher';
import Logo from './Logo';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
    isActive ? 'bg-forest-800/10 text-forest-900' : 'text-forest-800/75 hover:bg-forest-800/5 hover:text-forest-900');

export default function Navbar() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const unread = useUnreadNotifications(pathname);
  const isAdmin = profile?.role === 'admin'; // only shows the link; /admin is protected by AdminRoute and the database

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };
  const accountLinks = (mobile: boolean) =>
    loading ? null : user ? (
      <>
        <Link to="/notifications" aria-label={unread > 0 ? `${t('nav.notifications')} (${unread})` : t('nav.notifications')} className={cn('relative inline-flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-forest-800 hover:bg-forest-800/5', mobile ? 'col-span-2 border border-forest-800/25' : 'w-10')}>
          <Bell className="h-5 w-5" aria-hidden />{mobile && t('nav.notifications')}
          {unread > 0 && <span className="absolute -end-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-700 px-1 text-xs font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
        </Link>
        <Button to="/profile" variant={mobile ? 'outline' : 'ghost'}>
          <UserRound className="h-4 w-4" aria-hidden /> <span className="max-w-32 truncate">{profile?.full_name || t('nav.profile')}</span>
        </Button>
        <Button onClick={handleSignOut} variant={mobile ? 'outline' : 'primary'}>
          <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('nav.logout')}
        </Button>
      </>
    ) : (
      <>
        <Button to="/login" variant={mobile ? 'outline' : 'ghost'}>{t('nav.login')}</Button>
        <Button to="/register">{t('nav.register')}</Button>
      </>
    );

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-forest-800/10 bg-cream-100/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t('nav.main')}>
          {mainNav.map((n) => (
            <NavLink key={n.key} to={n.to} end={n.to === '/'} className={linkClass}>{t(`nav.${n.key}`)}</NavLink>
          ))}
          {user && <NavLink to="/dashboard" className={linkClass}>{t('nav.dashboard')}</NavLink>}
          {isAdmin && <NavLink to="/admin" className={linkClass}>{t('nav.admin')}</NavLink>}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          {accountLinks(false)}
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t('nav.closeMenu') : t('nav.menu')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-forest-800/20 text-forest-800"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>
      {open && (
        <div id="mobile-menu" className="border-t border-forest-800/10 bg-cream-50 lg:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {mainNav.map((n) => (
              <NavLink key={n.key} to={n.to} end={n.to === '/'} className={linkClass}>{t(`nav.${n.key}`)}</NavLink>
            ))}
            {user && <NavLink to="/dashboard" className={linkClass}>{t('nav.dashboard')}</NavLink>}
            {isAdmin && <NavLink to="/admin" className={linkClass}>{t('nav.admin')}</NavLink>}
            <div className="mt-3 grid grid-cols-2 gap-2">{accountLinks(true)}</div>
          </Container>
        </div>
      )}
    </header>
  );
}

import { Inbox, LayoutDashboard, ListChecks } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../../components/ui/Container';
import { cn } from '../../utils/cn';

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
    isActive ? 'bg-forest-800 text-cream-50' : 'text-forest-800/75 hover:bg-forest-800/5 hover:text-forest-900',
  );

/** Shared frame of the admin pages: heading + section tabs. The child page renders where <Outlet /> is. */
export default function AdminLayout() {
  const { t } = useTranslation('admin');
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('subtitle')}</p>

      <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-forest-800/10 pb-4" aria-label={t('tabs.label')}>
        <NavLink to="/admin" end className={tabClass}>
          <LayoutDashboard className="h-4 w-4" aria-hidden /> {t('tabs.dashboard')}
        </NavLink>
        <NavLink to="/admin/needs" className={tabClass}>
          <ListChecks className="h-4 w-4" aria-hidden /> {t('tabs.needs')}
        </NavLink>
        <NavLink to="/admin/messages" className={tabClass}>
          <Inbox className="h-4 w-4" aria-hidden /> {t('tabs.messages')}
        </NavLink>
      </nav>

      <div className="mt-8">
        <Outlet />
      </div>
    </Container>
  );
}

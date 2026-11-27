import { useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, ClipboardList, Clock, FileSearch, TriangleAlert, Wrench, XCircle, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import { useLocalized } from '../../hooks/useLocalized';
import { fetchAdminNeeds, fetchNeedStats } from '../../services/adminService';
import type { Need, NeedStats } from '../../types';
import { cn } from '../../utils/cn';
import { errorDetail } from '../../utils/errors';
import { categoryName, formatDate } from '../../utils/format';

type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; detail: string }
  | { status: 'done'; stats: NeedStats; pending: Need[] };

const cards: { key: keyof NeedStats; icon: LucideIcon; to: string; tone: string }[] = [
  { key: 'total', icon: ClipboardList, to: '/admin/needs', tone: 'bg-sage-100 text-forest-700' },
  { key: 'pending', icon: Clock, to: '/admin/needs?status=pending', tone: 'bg-accent-100 text-accent-700' },
  { key: 'approved', icon: CheckCircle2, to: '/admin/needs?status=approved', tone: 'bg-sage-100 text-forest-700' },
  { key: 'rejected', icon: XCircle, to: '/admin/needs?status=rejected', tone: 'bg-danger/10 text-danger' },
  { key: 'under_review', icon: FileSearch, to: '/admin/needs?status=under_review', tone: 'bg-cream-200 text-forest-800' },
  { key: 'in_progress', icon: Wrench, to: '/admin/needs?status=in_progress', tone: 'bg-accent-100 text-accent-700' },
  { key: 'resolved', icon: BadgeCheck, to: '/admin/needs?status=resolved', tone: 'bg-forest-800 text-cream-50' },
];

export default function AdminDashboardPage() {
  const { t } = useTranslation('admin');
  const { t: tn } = useTranslation('needs');
  const { lang } = useLocalized();
  const [state, setState] = useState<DashboardState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const numberLocale = lang === 'en' ? 'en-US' : 'ar-EG';

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    Promise.all([fetchNeedStats(), fetchAdminNeeds({ search: '', status: 'pending', page: 1, pageSize: 5 })])
      .then(([stats, pending]) => {
        if (active) setState({ status: 'done', stats, pending: pending.items });
      })
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load the admin dashboard:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (state.status === 'error') {
    return (
      <StateMessage
        tone="error"
        icon={TriangleAlert}
        title={t('dashboard.error.title')}
        text={t('dashboard.error.text')}
        detail={state.detail}
        action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('dashboard.error.retry')}</Button>}
      />
    );
  }

  return (
    <div>
      {/* Statistics */}
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ key, icon: Icon, to, tone }) => (
          <li key={key}>
            <Link to={to} className="flex h-full flex-col gap-4 rounded-2xl border border-forest-800/10 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-sage-400">
              <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', tone)}><Icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <p className="text-3xl font-extrabold text-forest-900">
                  {state.status === 'done' ? state.stats[key].toLocaleString(numberLocale) : <span className="inline-block h-8 w-12 animate-pulse rounded bg-sage-100" role="status" aria-label={t('loading')} />}
                </p>
                <p className="mt-1 text-sm font-semibold text-forest-800/70">{t(`stats.${key}`)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Newest pending needs */}
      <section className="mt-10 rounded-2xl border border-forest-800/10 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-forest-900">{t('dashboard.awaiting.title')}</h2>
            <p className="mt-1 text-sm text-forest-800/70">{t('dashboard.awaiting.text')}</p>
          </div>
          <Link to="/admin/needs?status=pending" className="text-sm font-bold text-forest-800 hover:text-accent-700">{t('dashboard.awaiting.all')}</Link>
        </div>

        {state.status === 'loading' && <div className="mt-5 space-y-3" aria-hidden>{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-cream-200" />)}</div>}
        {state.status === 'done' && state.pending.length === 0 && <p className="mt-5 rounded-xl bg-sage-50 px-4 py-6 text-center text-forest-800/70">{t('dashboard.awaiting.empty')}</p>}
        {state.status === 'done' && state.pending.length > 0 && (
          <ul className="mt-5 divide-y divide-forest-800/10">
            {state.pending.map((need) => (
              <li key={need.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link to={`/admin/needs/${need.id}`} dir="auto" className="block truncate text-start font-bold text-forest-900 hover:text-accent-700">{need.title}</Link>
                  <p className="mt-0.5 text-sm text-forest-800/65">
                    {need.categories ? categoryName(need.categories, lang) : tn('card.noCategory')} · {tn(`governorates.${need.governorate}`, { defaultValue: need.governorate })} · {formatDate(need.created_at, lang)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={need.status} />
                  <Button to={`/admin/needs/${need.id}`} variant="outline">{t('needs.view')}</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

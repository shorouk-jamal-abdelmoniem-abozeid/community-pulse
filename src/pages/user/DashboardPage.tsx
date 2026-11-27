import { useCallback, useEffect, useState } from 'react';
import { FileText, Loader2, ThumbsUp, TriangleAlert } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import MyComments from '../../components/dashboard/MyComments';
import NeedRow from '../../components/dashboard/NeedRow';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { fetchMyComments, fetchMyNeeds, fetchMyVotes, type MyComment, type MyVote } from '../../services/dashboardService';
import type { Need } from '../../types';
import { cn } from '../../utils/cn';
import { errorDetail } from '../../utils/errors';

const TABS = ['overview', 'needs', 'votes', 'comments'] as const;
type Tab = (typeof TABS)[number];

interface Data {
  needs: Need[];
  votes: MyVote[];
  comments: MyComment[];
}

/** /dashboard (logged-in users only, see ProtectedRoute). Shows only the signed-in user's own data. */
export default function DashboardPage() {
  const { t } = useTranslation('dashboard');
  const { user, profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // "Your need was deleted": set by the details page (router state, cleared after reading) or by a delete in this list.
  const [deleted, setDeleted] = useState((location.state as { notice?: string } | null)?.notice === 'deleted');
  useEffect(() => {
    if ((location.state as { notice?: string } | null)?.notice) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.pathname, location.search, location.state, navigate]);
  const requested = params.get('tab');
  const tab: Tab = TABS.find((x) => x === requested) ?? 'overview';
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setError(null);
    Promise.all([fetchMyNeeds(userId), fetchMyVotes(userId), fetchMyComments(userId)])
      .then(([needs, votes, comments]) => active && setData({ needs, votes, comments }))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load the dashboard:', err);
        if (active) setError(errorDetail(err));
      });
    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const onNeedDeleted = useCallback(() => {
    setDeleted(true);
    setReloadKey((k) => k + 1);
  }, []);
  const name = profile?.full_name || user?.email || '';

  const body = () => {
    if (error !== null) {
      return (
        <StateMessage tone="error" icon={TriangleAlert} title={t('error.title')} text={t('error.text')} detail={error}
          action={<Button variant="outline" onClick={reload}>{t('error.retry')}</Button>} />
      );
    }
    if (!data) {
      return <p role="status" className="flex items-center justify-center gap-3 py-16 text-forest-800/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}</p>;
    }
    if (tab === 'needs') {
      return data.needs.length === 0 ? (
        <StateMessage icon={FileText} title={t('needs.empty.title')} text={t('needs.empty.text')} action={<Button to="/submit">{t('needs.submit')}</Button>} />
      ) : (
        <ul className="divide-y divide-forest-800/10">{data.needs.map((n) => <NeedRow key={n.id} need={n} onDeleted={onNeedDeleted} />)}</ul>
      );
    }
    if (tab === 'votes') {
      return data.votes.length === 0 ? (
        <StateMessage icon={ThumbsUp} title={t('votes.empty.title')} text={t('votes.empty.text')} action={<Button to="/needs">{t('votes.browse')}</Button>} />
      ) : (
        <ul className="divide-y divide-forest-800/10">{data.votes.map((v) => <NeedRow key={v.need.id} need={v.need} date={v.created_at} />)}</ul>
      );
    }
    if (tab === 'comments') return <MyComments comments={data.comments} onChanged={reload} />;

    const count = (s: string) => data.needs.filter((n) => n.status === s).length;
    const stats = [
      { label: t('stats.total'), value: data.needs.length },
      { label: t('stats.pending'), value: count('pending') },
      { label: t('stats.approved'), value: count('approved') },
      { label: t('stats.rejected'), value: count('rejected') },
      { label: t('stats.votesReceived'), value: data.needs.reduce((sum, n) => sum + n.votes_count, 0) },
      { label: t('stats.comments'), value: data.comments.length },
    ];
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-forest-800/10 bg-white p-5 shadow-card">
            <p className="text-sm font-semibold text-forest-800/65">{s.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-forest-900">{s.value.toLocaleString()}</p>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('welcome', { name })}</h1>
      <p className="mt-2 text-forest-800/70">{t('subtitle')}</p>

      <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-forest-800/10 pb-4" aria-label={t('tabs.label')}>
        {TABS.map((x) => (
          <button
            key={x}
            type="button"
            aria-current={tab === x ? 'page' : undefined}
            onClick={() => {
              setDeleted(false);
              setParams(x === 'overview' ? {} : { tab: x }, { replace: true });
            }}
            className={cn(
              'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
              tab === x ? 'bg-forest-800 text-cream-50' : 'text-forest-800/75 hover:bg-forest-800/5 hover:text-forest-900',
            )}
          >
            {t(`tabs.${x}`)}
            {data && x !== 'overview' && <span className="text-xs opacity-70">({data[x === 'needs' ? 'needs' : x === 'votes' ? 'votes' : 'comments'].length})</span>}
          </button>
        ))}
      </nav>

      {deleted && <div className="mt-6"><Alert variant="success">{t('needs.deleted')}</Alert></div>}
      <div className="mt-8">{body()}</div>
      {tab === 'needs' && data && data.needs.length > 0 && <p className="mt-4 text-sm text-forest-800/60">{t('needs.note')} {t('needs.manageNote')}</p>}
    </Container>
  );
}

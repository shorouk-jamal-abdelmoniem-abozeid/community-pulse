import { useEffect, useState, type FormEvent } from 'react';
import { FileSearch, Search, TriangleAlert, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ModerationButtons from '../../components/admin/ModerationButtons';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { fieldClasses } from '../../components/ui/fieldStyles';
import Pagination from '../../components/ui/Pagination';
import SelectField from '../../components/ui/SelectField';
import StateMessage from '../../components/ui/StateMessage';
import StatusBadge from '../../components/ui/StatusBadge';
import NeedImage from '../../components/needs/NeedImage';
import { useLocalized } from '../../hooks/useLocalized';
import { ADMIN_PAGE_SIZE, fetchAdminNeeds, updateNeedStatus } from '../../services/adminService';
import type { Need } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';
import { categoryName, formatDate } from '../../utils/format';

const STATUSES = ['pending', 'approved', 'rejected', 'under_review', 'in_progress', 'resolved'] as const;

type ListState =
  | { status: 'loading' }
  | { status: 'error'; detail: string }
  | { status: 'done'; items: Need[]; total: number };

type Notice = { type: 'success' | 'error'; text: string; detail?: string };

export default function AdminNeedsPage() {
  const { t } = useTranslation('admin');
  const { t: tn } = useTranslation('needs');
  const { t: tc } = useTranslation();
  const { lang } = useLocalized();

  // Filters live in the URL (?q=...&status=...&page=...), e.g. /admin/needs?status=pending
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const [searchText, setSearchText] = useState(q);
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  function updateParams(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  }

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    fetchAdminNeeds({ search: q, status, page })
      .then(({ items, total }) => {
        if (active) setState({ status: 'done', items, total });
      })
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load needs for admin:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      });
    return () => {
      active = false;
    };
  }, [q, status, page, reloadKey]);

  // If the page is now empty (e.g. the last need on it was moderated), go back to the first page.
  useEffect(() => {
    if (state.status === 'done' && state.items.length === 0 && page > 1) updateParams({ page: '' });
  }, [state, page]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchText.trim(), page: '' });
  };
  const clearFilters = () => {
    setSearchText('');
    setParams(new URLSearchParams());
  };

  async function moderate(need: Need, newStatus: 'approved' | 'rejected') {
    setBusyId(need.id);
    setNotice(null);
    try {
      await updateNeedStatus(need.id, newStatus);
      setNotice({ type: 'success', text: t(`notice.${newStatus === 'approved' ? 'approved' : 'rejected'}`, { title: need.title }) });
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to update need status:', err);
      setNotice({ type: 'error', text: tn(errorKey(err)), detail: errorDetail(err) });
    } finally {
      setBusyId(null);
    }
  }

  const hasFilters = Boolean(q || status);
  const totalPages = state.status === 'done' ? Math.max(1, Math.ceil(state.total / ADMIN_PAGE_SIZE)) : 1;

  return (
    <div>
      <h2 className="text-2xl font-bold text-forest-900">{t('needs.title')}</h2>
      <p className="mt-1 text-forest-800/70">{t('needs.subtitle')}</p>

      {/* Search + status filter */}
      <div className="mt-6 grid gap-4 rounded-2xl border border-forest-800/10 bg-white p-4 sm:grid-cols-[1fr_16rem] sm:p-5">
        <form onSubmit={onSearch} role="search" className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="admin-search" className="mb-1.5 block text-sm font-semibold text-forest-900">{t('needs.searchLabel')}</label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-forest-800/50" aria-hidden />
              <input
                id="admin-search"
                type="search"
                dir="auto"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t('needs.searchPlaceholder')}
                maxLength={100}
                className={fieldClasses(false, 'h-12 ps-11 text-start')}
              />
            </div>
          </div>
          <Button type="submit" size="lg">{t('needs.searchButton')}</Button>
        </form>
        <SelectField label={t('needs.statusLabel')} value={status} onChange={(e) => updateParams({ status: e.target.value, page: '' })}>
          <option value="">{t('needs.allStatuses')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{tc(`status.${s}`)}</option>)}
        </SelectField>
      </div>

      <div className="mt-6 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-forest-800/70" aria-live="polite">
          {state.status === 'done' ? t('needs.resultsCount', { total: state.total }) : ''}
        </p>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700">
            <X className="h-4 w-4" aria-hidden /> {t('needs.clearFilters')}
          </button>
        )}
      </div>

      {notice && (
        <div className="mt-2">
          <Alert variant={notice.type}>
            {notice.text}
            {notice.type === 'error' && notice.detail && import.meta.env.DEV && <span dir="ltr" className="mt-1 block text-start font-mono text-xs">{notice.detail}</span>}
          </Alert>
        </div>
      )}

      <div className="mt-4">
        {state.status === 'loading' && (
          <div className="space-y-3" role="status" aria-label={t('needs.loading')}>
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl border border-forest-800/10 bg-white" />)}
          </div>
        )}

        {state.status === 'error' && (
          <StateMessage
            tone="error"
            icon={TriangleAlert}
            title={t('needs.error.title')}
            text={t('needs.error.text')}
            detail={state.detail}
            action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('needs.error.retry')}</Button>}
          />
        )}

        {state.status === 'done' && state.items.length === 0 && (
          <StateMessage
            icon={FileSearch}
            title={t('needs.empty.title')}
            text={t('needs.empty.text')}
            action={hasFilters ? <Button variant="outline" onClick={clearFilters}>{t('needs.clearFilters')}</Button> : undefined}
          />
        )}

        {state.status === 'done' && state.items.length > 0 && (
          <>
            <ul className="space-y-3">
              {state.items.map((need) => (
                <li key={need.id} className="flex flex-col gap-4 rounded-2xl border border-forest-800/10 bg-white p-4 shadow-card sm:flex-row sm:items-center">
                  <NeedImage path={need.image_path} alt="" className="h-32 w-full shrink-0 rounded-xl sm:h-20 sm:w-28" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={need.status} />
                      <span className="text-sm text-forest-800/65">{t('needs.submittedOn', { date: formatDate(need.created_at, lang) })}</span>
                    </div>
                    <Link to={`/admin/needs/${need.id}`} dir="auto" className="mt-1.5 block truncate text-start text-lg font-bold text-forest-900 hover:text-accent-700">{need.title}</Link>
                    <p className="truncate text-sm text-forest-800/65">
                      {need.categories ? categoryName(need.categories, lang) : tn('card.noCategory')} · {tn(`governorates.${need.governorate}`, { defaultValue: need.governorate })}{lang === 'ar' ? '، ' : ', '}<span dir="auto">{need.city}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Button to={`/admin/needs/${need.id}`} variant="ghost">{t('needs.view')}</Button>
                    <ModerationButtons
                      status={need.status}
                      busy={busyId === need.id}
                      onApprove={() => moderate(need, 'approved')}
                      onReject={() => moderate(need, 'rejected')}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={(p) => updateParams({ page: p > 1 ? String(p) : '' })}
              prevLabel={tn('pagination.prev')}
              nextLabel={tn('pagination.next')}
              statusLabel={tn('pagination.status', { page, total: totalPages })}
            />
          </>
        )}
      </div>
    </div>
  );
}

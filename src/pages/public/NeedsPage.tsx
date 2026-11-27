import { useEffect, useState, type FormEvent } from 'react';
import { DatabaseZap, FileSearch, Plus, Search, TriangleAlert, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import NeedCard, { NeedCardSkeleton } from '../../components/needs/NeedCard';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import { fieldClasses } from '../../components/ui/fieldStyles';
import Pagination from '../../components/ui/Pagination';
import SelectField from '../../components/ui/SelectField';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { useCategories } from '../../hooks/useCategories';
import { useLocalized } from '../../hooks/useLocalized';
import { fetchNeeds, PAGE_SIZE } from '../../services/needsService';
import type { Need } from '../../types';
import { categoryName } from '../../utils/format';
import { errorDetail } from '../../utils/errors';

type ListState =
  | { status: 'loading' }
  | { status: 'error'; detail: string }
  | { status: 'done'; items: Need[]; total: number };

export default function NeedsPage() {
  const { t } = useTranslation('needs');
  const { configured } = useAuth();
  const { lang } = useLocalized();
  const { categories } = useCategories();

  // The filters live in the URL (?q=...&category=...&page=...) so links such as /needs?category=education work.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const [searchText, setSearchText] = useState(q);
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0); // incremented by the "Try again" button

  function updateParams(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  }

  // Load the needs whenever a filter, the page or the reload counter changes.
  useEffect(() => {
    if (!configured) return;
    let active = true;
    setState({ status: 'loading' });
    fetchNeeds({ search: q, categorySlug: category, page })
      .then(({ items, total }) => {
        if (active) setState({ status: 'done', items, total });
      })
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load needs:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      });
    return () => {
      active = false;
    };
  }, [configured, q, category, page, reloadKey]);

  // If the URL asks for a page past the end (e.g. ?page=99), go back to the first page.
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

  if (!configured) {
    return (
      <Container className="py-12">
        <StateMessage icon={DatabaseZap} title={t('setup.title')} text={t('setup.text')} />
      </Container>
    );
  }

  const hasFilters = Boolean(q || category);
  const totalPages = state.status === 'done' ? Math.max(1, Math.ceil(state.total / PAGE_SIZE)) : 1;

  return (
    <Container className="py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('list.title')}</h1>
          <p className="mt-2 text-forest-800/70">{t('list.subtitle')}</p>
        </div>
        <Button to="/submit" variant="accent">
          <Plus className="h-4 w-4" aria-hidden /> {t('list.submit')}
        </Button>
      </div>

      {/* Search + category filter */}
      <div className="mt-8 grid gap-4 rounded-2xl border border-forest-800/10 bg-white p-4 sm:grid-cols-[1fr_16rem] sm:p-5">
        <form onSubmit={onSearch} role="search" className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="needs-search" className="mb-1.5 block text-sm font-semibold text-forest-900">{t('list.searchLabel')}</label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-forest-800/50" aria-hidden />
              <input
                id="needs-search"
                type="search"
                dir="auto"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t('list.searchPlaceholder')}
                maxLength={100}
                className={fieldClasses(false, 'h-12 ps-11 text-start')}
              />
            </div>
          </div>
          <Button type="submit" size="lg">{t('list.searchButton')}</Button>
        </form>

        <SelectField
          label={t('list.categoryLabel')}
          value={category}
          onChange={(e) => updateParams({ category: e.target.value, page: '' })}
        >
          <option value="">{t('list.allCategories')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{categoryName(c, lang)}</option>
          ))}
        </SelectField>
      </div>

      {/* Results */}
      <div className="mt-6 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-forest-800/70" aria-live="polite">
          {state.status === 'done' ? t('list.resultsCount', { total: state.total }) : ''}
        </p>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700">
            <X className="h-4 w-4" aria-hidden /> {t('list.clearFilters')}
          </button>
        )}
      </div>

      <div className="mt-4">
        {state.status === 'loading' && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label={t('list.loading')}>
            {Array.from({ length: 6 }, (_, i) => <NeedCardSkeleton key={i} />)}
          </div>
        )}

        {state.status === 'error' && (
          <StateMessage
            tone="error"
            icon={TriangleAlert}
            title={t('list.error.title')}
            text={t('list.error.text')}
            detail={state.detail}
            action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('list.error.retry')}</Button>}
          />
        )}

        {state.status === 'done' && state.items.length === 0 && (
          hasFilters ? (
            <StateMessage
              icon={FileSearch}
              title={t('list.noResults.title')}
              text={t('list.noResults.text')}
              action={<Button variant="outline" onClick={clearFilters}>{t('list.clearFilters')}</Button>}
            />
          ) : (
            <StateMessage
              icon={FileSearch}
              title={t('list.empty.title')}
              text={t('list.empty.text')}
              action={<Button to="/submit" variant="accent">{t('list.submit')}</Button>}
            />
          )
        )}

        {state.status === 'done' && state.items.length > 0 && (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {state.items.map((need) => (
                <li key={need.id}><NeedCard need={need} /></li>
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={(p) => updateParams({ page: p > 1 ? String(p) : '' })}
              prevLabel={t('pagination.prev')}
              nextLabel={t('pagination.next')}
              statusLabel={t('pagination.status', { page, total: totalPages })}
            />
          </>
        )}
      </div>
    </Container>
  );
}

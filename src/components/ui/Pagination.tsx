import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  prevLabel: string;
  nextLabel: string;
  statusLabel: string; // e.g. "Page 2 of 5"
}

const buttonClass =
  'inline-flex h-10 items-center gap-1.5 rounded-xl border border-forest-800/20 bg-white px-4 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-800/5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white';

/** Previous / Next pager. Arrows are flipped automatically in RTL. */
export default function Pagination({ page, totalPages, onChange, prevLabel, nextLabel, statusLabel }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-10 flex items-center justify-between gap-3" aria-label={statusLabel}>
      <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {prevLabel}
      </button>
      <span className="text-sm font-medium text-forest-800/70">{statusLabel}</span>
      <button type="button" className={buttonClass} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {nextLabel} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
      </button>
    </nav>
  );
}

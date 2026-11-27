import { useTranslation } from 'react-i18next';
import type { CountItem } from '../../services/reportsService';
import StateMessage from '../ui/StateMessage';
import { BarChart3 } from 'lucide-react';

interface BarListProps {
  title: string;
  items: CountItem[];
  /** Turns a database key (e.g. "approved") into the label in the active language. */
  label: (key: string) => string;
  /** Show only the biggest N rows. */
  limit?: number;
}

/** Horizontal bar chart made of plain HTML: follows RTL/LTR automatically and needs no chart library. */
export default function BarList({ title, items, label, limit }: BarListProps) {
  const { t } = useTranslation('reports');
  const rows = limit ? items.slice(0, limit) : items;
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = items.reduce((sum, r) => sum + r.count, 0);

  return (
    <section className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card" aria-label={title}>
      <h2 className="text-lg font-extrabold text-forest-900">{title}</h2>
      {rows.length === 0 ? (
        <div className="mt-4"><StateMessage icon={BarChart3} title={t('noData')} /></div>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-forest-900">{label(r.key)}</span>
                <span className="shrink-0 text-forest-800/65">{r.count.toLocaleString()} · {Math.round((r.count / total) * 100)}%</span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-sage-100" role="presentation">
                <div className="h-full rounded-full bg-forest-700" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

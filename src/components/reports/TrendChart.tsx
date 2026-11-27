import { useTranslation } from 'react-i18next';
import { useLocalized } from '../../hooks/useLocalized';
import { formatDate } from '../../utils/format';

interface TrendChartProps {
  points: { day: string; count: number }[];
}

const W = 640;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 36 };

/** Votes-per-day area chart drawn as inline SVG (the time axis always runs left to right, also in Arabic). */
export default function TrendChart({ points }: TrendChartProps) {
  const { t } = useTranslation('reports');
  const { lang } = useLocalized();
  const max = Math.max(1, ...points.map((p) => p.count));
  const step = points.length > 1 ? (W - PAD.left - PAD.right) / (points.length - 1) : 0;
  const x = (i: number) => PAD.left + i * step;
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.count).toFixed(1)}`).join(' ');
  const area = points.length ? `${line} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : '';
  const total = points.reduce((sum, p) => sum + p.count, 0);
  const ticks = [0, Math.ceil(max / 2), max];

  return (
    <svg  viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('trend.aria', { total })}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-forest-800/10" strokeWidth="1" />
          <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-forest-800/60 text-[11px]">{v}</text>
        </g>
      ))}
      {area && <path d={area} className="fill-accent-500/20" />}
      {line && <path d={line} fill="none" className="stroke-accent-700" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {points.length > 0 && (
        <>
          <text x={PAD.left} y={H - 8} textAnchor="start" className="fill-forest-800/60 text-[11px]">{formatDate(points[0].day, lang)}</text>
          <text x={W - PAD.right} y={H - 8} textAnchor="end" className="fill-forest-800/60 text-[11px]">{formatDate(points[points.length - 1].day, lang)}</text>
        </>
      )}
    </svg>
  );
}

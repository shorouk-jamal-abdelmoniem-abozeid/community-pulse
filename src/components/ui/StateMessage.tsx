import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
  tone?: 'neutral' | 'error';
  /** Technical details; only displayed in development builds (npm run dev) to help debugging. */
  detail?: string;
}

/** Empty / error / not-found message used by the needs pages. */
export default function StateMessage({ icon: Icon, title, text, action, tone = 'neutral', detail }: StateMessageProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className="flex flex-col items-center rounded-2xl border border-dashed border-forest-800/20 bg-white/60 px-6 py-14 text-center"
    >
      <span className={cn('flex h-14 w-14 items-center justify-center rounded-2xl', tone === 'error' ? 'bg-danger/10 text-danger' : 'bg-sage-100 text-forest-700')}>
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-bold text-forest-900">{title}</h2>
      {text && <p className="mt-2 max-w-md text-forest-800/70">{text}</p>}
      {detail && import.meta.env.DEV && (
        <p dir="ltr" className="mt-3 max-w-md break-words rounded-lg bg-cream-200 px-3 py-2 text-start font-mono text-xs text-forest-800">{detail}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

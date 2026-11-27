import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../utils/cn';

type AlertVariant = 'error' | 'success' | 'info';

const icons = { error: AlertCircle, success: CheckCircle2, info: Info };
const tones: Record<AlertVariant, string> = {
  error: 'border-danger/30 bg-danger/5 text-danger',
  success: 'border-forest-600/30 bg-sage-100 text-forest-800',
  info: 'border-accent-700/30 bg-accent-100/60 text-accent-700',
};

export default function Alert({ variant, children }: { variant: AlertVariant; children: ReactNode }) {
  const Icon = icons[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium', tones[variant])}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

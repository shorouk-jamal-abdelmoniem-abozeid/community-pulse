import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'light';
type Size = 'md' | 'lg';

interface ButtonProps {
  variant?: Variant;
  size?: Size;
  to?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}

const variants: Record<Variant, string> = {
  primary: 'bg-forest-800 text-cream-50 hover:bg-forest-700',
  accent: 'bg-accent-700 text-white hover:bg-accent-500',
  outline: 'border border-forest-800/25 text-forest-800 hover:bg-forest-800/5',
  ghost: 'text-forest-800 hover:bg-forest-800/5',
  light: 'bg-cream-50 text-forest-800 hover:bg-white',
};
const sizes: Record<Size, string> = { md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' };

export default function Button({ variant = 'primary', size = 'md', to, onClick, type = 'button', disabled, className, children, ariaLabel }: ButtonProps) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-200 whitespace-nowrap',
    'disabled:cursor-not-allowed disabled:opacity-60',
    variants[variant], sizes[size], className,
  );
  if (to) return <Link to={to} className={classes} aria-label={ariaLabel}>{children}</Link>;
  return <button type={type} onClick={onClick} disabled={disabled} className={classes} aria-label={ariaLabel}>{children}</button>;
}

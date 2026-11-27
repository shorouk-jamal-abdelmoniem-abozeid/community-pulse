import { cn } from '../../utils/cn';

/** Same look as FormField's input, shared by the textarea, select and search box. */
export const fieldClasses = (hasError = false, extra?: string) =>
  cn(
    'w-full rounded-xl border bg-white px-4 text-forest-900 placeholder:text-forest-800/40 transition-colors',
    'focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20',
    hasError ? 'border-danger' : 'border-forest-800/20',
    extra,
  );

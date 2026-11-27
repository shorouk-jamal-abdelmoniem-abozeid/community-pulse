import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/cn';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  showLabel?: string;
  hideLabel?: string;
}

/** Labelled input compatible with react-hook-form's register(). Password fields get a show/hide toggle. */
const FormField = forwardRef<HTMLInputElement, FormFieldProps>(function FormField(
  { label, error, hint, type = 'text', className, showLabel, hideLabel, ...rest }, ref,
) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-forest-900">{label}</label>
      <div className="relative">
        <input
          {...rest}
          ref={ref}
          id={id}
          type={isPassword && visible ? 'text' : type}
          dir={type === 'email' ? 'ltr' : rest.dir}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'h-12 w-full rounded-xl border bg-white px-4 text-forest-900 placeholder:text-forest-800/40 transition-colors',
            'focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20',
            error ? 'border-danger' : 'border-forest-800/20',
            isPassword && 'pe-12',
            type === 'email' && 'text-start',
            className,
          )}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? hideLabel : showLabel}
            className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-forest-800/60 hover:bg-forest-800/5 hover:text-forest-900"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-forest-800/60">{hint}</p>
      ) : null}
    </div>
  );
});

export default FormField;

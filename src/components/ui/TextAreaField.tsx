import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { fieldClasses } from './fieldStyles';

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

/** Labelled textarea compatible with react-hook-form's register(). dir="auto" lets Arabic or English text align correctly. */
const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, error, hint, className, ...rest }, ref,
) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-forest-900">{label}</label>
      <textarea
        dir="auto"
        {...rest}
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={fieldClasses(Boolean(error), `min-h-36 py-3 text-start ${className ?? ''}`)}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-forest-800/60">{hint}</p>
      ) : null}
    </div>
  );
});

export default TextAreaField;

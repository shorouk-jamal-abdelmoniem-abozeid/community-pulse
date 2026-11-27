import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../../services/needsService';
import Button from '../ui/Button';
import NeedImage from './NeedImage';

interface ImageUploadFieldProps {
  /** The chosen image (always a valid one), or null. */
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  /** Edit mode: path of the photo that is already stored (null / undefined = the need has no photo). */
  existingPath?: string | null;
  /** Edit mode: true when the user chose to delete the stored photo. */
  removeExisting?: boolean;
  onRemoveExistingChange?: (remove: boolean) => void;
}

/** Returns a translation key (namespace "needs") when the file is not allowed. */
function checkFile(file: File): string | null {
  if (!(file.type in IMAGE_TYPES)) return 'validation.imageType'; // only JPG / JPEG, PNG, WEBP
  if (file.size > MAX_IMAGE_BYTES) return 'validation.imageSize'; // max 5 MB
  return null;
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Optional image picker with preview, "change" and "remove". The upload itself happens when the form is submitted.
 * In edit mode (existingPath given) it also supports keeping, replacing or removing the stored photo:
 *   keep    = no new file, removeExisting false   -> shows the stored photo with "Replace" / "Remove"
 *   replace = a new file is chosen                -> shows the new photo with "Change" / "Remove"
 *   remove  = no file, removeExisting true        -> shows the empty picker and "Keep current photo"
 */
export default function ImageUploadField({ file, onChange, disabled, existingPath, removeExisting = false, onRemoveExistingChange }: ImageUploadFieldProps) {
  const { t } = useTranslation('needs');
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Build a temporary local URL for the preview and release it when the image changes or the form closes.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = ''; // lets the user pick the same file again after removing it
    if (!picked) return;
    const problem = checkFile(picked);
    setErrorKey(problem);
    if (!problem) onChange(picked); // an invalid file never replaces a valid one that is already chosen
  };

  const hasExisting = Boolean(existingPath);

  // "Remove" always means the need ends up without a photo; with a stored photo that is remembered until the form is saved.
  const remove = () => {
    setErrorKey(null);
    onChange(null);
    if (hasExisting) onRemoveExistingChange?.(true);
  };

  const keepCurrent = () => {
    setErrorKey(null);
    onChange(null);
    onRemoveExistingChange?.(false);
  };

  const showStored = hasExisting && !removeExisting && !file;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-forest-900">{t('submit.image.label')}</span>
      <input
        ref={inputRef}
        type="file"
        accept={Object.keys(IMAGE_TYPES).join(',')}
        onChange={onPick}
        disabled={disabled}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />

      {showStored ? (
        <div className="rounded-xl border border-forest-800/20 bg-white p-3">
          <NeedImage path={existingPath ?? null} alt={t('submit.image.current')} className="h-48 w-full rounded-lg sm:h-64" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-forest-800/70">{t('submit.image.current')}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={disabled}>
                <RefreshCw className="h-4 w-4" aria-hidden /> {t('submit.image.replace')}
              </Button>
              <Button variant="outline" onClick={remove} disabled={disabled}>
                <Trash2 className="h-4 w-4" aria-hidden /> {t('submit.image.remove')}
              </Button>
            </div>
          </div>
        </div>
      ) : file && previewUrl ? (
        <div className="rounded-xl border border-forest-800/20 bg-white p-3">
          <img src={previewUrl} alt={t('submit.image.previewAlt')} className="max-h-64 w-full rounded-lg bg-sage-100 object-contain" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p dir="ltr" className="min-w-0 truncate text-start text-sm text-forest-800/70">{file.name} · {formatSize(file.size)}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={disabled}>
                <RefreshCw className="h-4 w-4" aria-hidden /> {t('submit.image.change')}
              </Button>
              <Button variant="outline" onClick={remove} disabled={disabled}>
                <Trash2 className="h-4 w-4" aria-hidden /> {t('submit.image.remove')}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-forest-800/30 bg-cream-50 px-4 py-8 text-center transition-colors hover:bg-sage-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ImagePlus className="h-8 w-8 text-forest-700" aria-hidden />
          <span className="font-semibold text-forest-900">{t('submit.image.add')}</span>
          <span className="text-sm text-forest-800/60">{t('submit.image.hint')}</span>
        </button>
      )}

      {hasExisting && removeExisting && !file && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm font-medium text-danger">{t('submit.image.removedNote')}</p>
          <Button variant="ghost" onClick={keepCurrent} disabled={disabled}>{t('submit.image.keepCurrent')}</Button>
        </div>
      )}

      {errorKey && <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{t(errorKey)}</p>}
    </div>
  );
}

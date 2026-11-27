import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useCategories } from '../../hooks/useCategories';
import { useLocalized } from '../../hooks/useLocalized';
import type { ImageChange, NeedFormValues } from '../../types';
import { categoryName } from '../../utils/format';
import { governorateKeys } from '../../utils/governorates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import FormField from '../ui/FormField';
import SelectField from '../ui/SelectField';
import TextAreaField from '../ui/TextAreaField';
import ImageUploadField from './ImageUploadField';

// The limits mirror the CHECK constraints in supabase/migrations/001_schema.sql.
// Messages are translation keys (namespace "needs") resolved at render time so they follow the active language.
const schema = z.object({
  title: z.string().trim().min(1, 'validation.titleRequired').min(5, 'validation.titleShort').max(150, 'validation.titleLong'),
  description: z.string().trim().min(1, 'validation.descriptionRequired').min(20, 'validation.descriptionShort').max(5000, 'validation.descriptionLong'),
  categoryId: z.string().min(1, 'validation.categoryRequired'),
  governorate: z.string().min(1, 'validation.governorateRequired')
    .refine((v) => (governorateKeys as readonly string[]).includes(v), 'validation.governorateRequired'),
  city: z.string().trim().min(1, 'validation.cityRequired').min(2, 'validation.cityShort').max(100, 'validation.cityLong'),
});

/** What the parent reports back when saving failed: a translation key (namespace "needs") and a technical detail (dev builds only). */
export interface SubmitFailure {
  key: string;
  detail: string;
}

interface NeedFormProps {
  /** Initial values. Create: empty. Edit: the stored need. */
  defaultValues: NeedFormValues;
  /** Edit mode: path of the photo already stored for this need (enables keep / replace / remove). */
  existingImagePath?: string | null;
  /** Info box shown at the top of the form (for example "new needs are reviewed first"). */
  notice: string;
  submitLabel: string;
  submittingLabel: string;
  /** Edit mode: shows a Cancel button that calls this. */
  onCancel?: () => void;
  cancelLabel?: string;
  /** Saves the need. Resolve with nothing on success, or with a failure to show inside the form. */
  onSubmit: (values: NeedFormValues, image: ImageChange) => Promise<SubmitFailure | void>;
}

/**
 * The form used by BOTH "Submit a need" (/submit) and "Edit a need" (/needs/:id/edit), so validation, fields and
 * photo handling exist only once. The parent decides what "save" does (insert or update).
 */
export default function NeedForm({ defaultValues, existingImagePath = null, notice, submitLabel, submittingLabel, onCancel, cancelLabel, onSubmit }: NeedFormProps) {
  const { t } = useTranslation('needs');
  const { lang } = useLocalized();
  const { categories, loading: categoriesLoading, error: categoriesFailed } = useCategories();
  const [formError, setFormError] = useState<SubmitFailure | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null); // a new photo, uploaded on submit
  const [removeExisting, setRemoveExisting] = useState(false); // edit mode: delete the stored photo on submit

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<NeedFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues,
  });
  const msg = (key?: string) => (key ? t(key) : undefined);

  // A <select> cannot show a value before its <option>s exist. Edit mode therefore applies the stored category once the list has
  // loaded (the select is disabled until then, so the user cannot have changed it). A category that is no longer listed
  // (inactive) is left empty and the user must pick another one.
  const storedCategoryId = defaultValues.categoryId;
  useEffect(() => {
    if (categoriesLoading || !storedCategoryId) return;
    if (categories.some((c) => c.id === storedCategoryId)) setValue('categoryId', storedCategoryId);
  }, [categoriesLoading, categories, storedCategoryId, setValue]);

  const submit = async (values: NeedFormValues) => {
    setFormError(null);
    const image: ImageChange = imageFile ? { kind: 'replace', file: imageFile } : removeExisting && existingImagePath ? { kind: 'remove' } : { kind: 'keep' };
    const failure = await onSubmit(values, image);
    if (failure) setFormError(failure);
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="mt-8 space-y-5 rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
      <Alert variant="info">{notice}</Alert>
      {formError && (
        <Alert variant="error">
          {t(formError.key)}
          {import.meta.env.DEV && <span dir="ltr" className="mt-1 block text-start font-mono text-xs">{formError.detail}</span>}
        </Alert>
      )}
      {categoriesFailed && <Alert variant="error">{t('submit.categoriesError')}</Alert>}
      {!categoriesLoading && !categoriesFailed && categories.length === 0 && <Alert variant="info">{t('submit.noCategories')}</Alert>}

      <FormField
        label={t('submit.fields.title')}
        dir="auto"
        maxLength={150}
        placeholder={t('submit.fields.titlePlaceholder')}
        error={msg(errors.title?.message)}
        {...register('title')}
      />

      <TextAreaField
        label={t('submit.fields.description')}
        rows={6}
        maxLength={5000}
        placeholder={t('submit.fields.descriptionPlaceholder')}
        hint={t('submit.fields.descriptionHint')}
        error={msg(errors.description?.message)}
        {...register('description')}
      />

      <SelectField label={t('submit.fields.category')} error={msg(errors.categoryId?.message)} disabled={categoriesLoading} {...register('categoryId')}>
        <option value="">{categoriesLoading ? t('submit.loadingCategories') : t('submit.fields.categoryPlaceholder')}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{categoryName(c, lang)}</option>
        ))}
      </SelectField>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label={t('submit.fields.governorate')} error={msg(errors.governorate?.message)} {...register('governorate')}>
          <option value="">{t('submit.fields.governoratePlaceholder')}</option>
          {governorateKeys.map((key) => (
            <option key={key} value={key}>{t(`governorates.${key}`)}</option>
          ))}
        </SelectField>
        <FormField
          label={t('submit.fields.city')}
          autoComplete="address-level2"
          dir="auto"
          maxLength={100}
          placeholder={t('submit.fields.cityPlaceholder')}
          error={msg(errors.city?.message)}
          {...register('city')}
        />
      </div>

      <ImageUploadField
        file={imageFile}
        onChange={setImageFile}
        disabled={isSubmitting}
        existingPath={existingImagePath}
        removeExisting={removeExisting}
        onRemoveExistingChange={setRemoveExisting}
      />

      <div className={onCancel ? 'flex flex-col gap-3 sm:flex-row' : undefined}>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {submittingLabel}</> : submitLabel}
        </Button>
        {onCancel && <Button size="lg" variant="outline" className="w-full" onClick={onCancel} disabled={isSubmitting}>{cancelLabel}</Button>}
      </div>
    </form>
  );
}

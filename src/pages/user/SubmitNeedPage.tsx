import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import NeedForm, { type SubmitFailure } from '../../components/needs/NeedForm';
import { useAuth } from '../../hooks/useAuth';
import { createNeed, removeNeedImage, uploadNeedImage } from '../../services/needsService';
import type { ImageChange, NeedFormValues } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';

const EMPTY: NeedFormValues = { title: '', description: '', categoryId: '', governorate: '', city: '' };

/** /submit. The form itself (fields, validation, photo picker) is shared with the edit page: see components/needs/NeedForm.tsx. */
export default function SubmitNeedPage() {
  const { t } = useTranslation('needs');
  const { user } = useAuth(); // this page is wrapped in <ProtectedRoute>, so a user always exists here
  const [createdId, setCreatedId] = useState<string | null>(null);

  const onSubmit = async (values: NeedFormValues, image: ImageChange): Promise<SubmitFailure | void> => {
    if (!user) return;

    // Step 1 (optional): upload the photo. A failed upload stops here and nothing is saved.
    let imagePath: string | null = null;
    if (image.kind === 'replace') {
      try {
        imagePath = await uploadNeedImage(image.file, user.id);
      } catch (err: unknown) {
        console.error('[Community Pulse] Failed to upload image:', err);
        return { key: 'errors.imageUpload', detail: errorDetail(err) };
      }
    }

    // Step 2: save the need (with the image path, if there is one).
    try {
      const id = await createNeed({ ...values, imagePath }, user.id);
      setCreatedId(id);
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to submit need:', err);
      if (imagePath) await removeNeedImage(imagePath); // do not leave an unused photo in storage
      return { key: errorKey(err), detail: errorDetail(err) };
    }
  };

  if (createdId) {
    return (
      <Container className="flex max-w-xl justify-center py-12 sm:py-16">
        <div className="w-full rounded-2xl border border-forest-800/10 bg-white p-8 text-center shadow-card">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sage-100 text-forest-700"><CheckCircle2 className="h-8 w-8" aria-hidden /></span>
          <h1 className="mt-5 text-2xl font-extrabold text-forest-900">{t('submit.success.title')}</h1>
          <p className="mt-3 text-forest-800/75">{t('submit.success.text')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button to={`/needs/${createdId}`}>{t('submit.success.view')}</Button>
            <Button variant="outline" onClick={() => setCreatedId(null)}>{t('submit.success.another')}</Button>
            <Button to="/needs" variant="ghost">{t('submit.success.browse')}</Button>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="max-w-2xl py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('submit.title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('submit.subtitle')}</p>
      <NeedForm
        defaultValues={EMPTY}
        notice={t('submit.reviewNote')}
        submitLabel={t('submit.submit')}
        submittingLabel={t('submit.submitting')}
        onSubmit={onSubmit}
      />
    </Container>
  );
}

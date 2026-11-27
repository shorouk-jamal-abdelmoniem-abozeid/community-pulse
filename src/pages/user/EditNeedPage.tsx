import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, DatabaseZap, FileQuestion, Loader2, Lock, TriangleAlert } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import NeedForm, { type SubmitFailure } from '../../components/needs/NeedForm';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { fetchNeedById, saveNeedEdit } from '../../services/needsService';
import type { ImageChange, Need, NeedFormValues } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type EditState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; detail: string }
  | { status: 'done'; need: Need };

/**
 * /needs/:id/edit (logged-in users, see ProtectedRoute). Only the owner of a PENDING need can use it.
 * The page checks this to show a clear message; the database enforces it with RLS, so a direct API call fails too.
 */
export default function EditNeedPage() {
  const { t } = useTranslation('needs');
  const { id = '' } = useParams();
  const { configured, user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<EditState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!configured) return;
    if (!UUID.test(id)) {
      setState({ status: 'notFound' });
      return;
    }
    let active = true;
    setState({ status: 'loading' });
    fetchNeedById(id)
      .then((need) => active && setState(need ? { status: 'done', need } : { status: 'notFound' }))
      .catch((err: unknown) => {
        console.error('[Community Pulse] Failed to load need for editing:', err);
        if (active) setState({ status: 'error', detail: errorDetail(err) });
      });
    return () => {
      active = false;
    };
  }, [configured, id, reloadKey]);

  const detailsPath = `/needs/${id}`;
  const backLink = (
    <Link to="/dashboard?tab=needs" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700">
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('edit.back')}
    </Link>
  );
  const wrap = (children: ReactNode) => (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="mb-6">{backLink}</div>
      {children}
    </Container>
  );

  if (!configured) {
    return <Container className="py-12"><StateMessage icon={DatabaseZap} title={t('setup.title')} text={t('setup.text')} /></Container>;
  }
  if (state.status === 'loading') {
    return (
      <Container className="flex min-h-[50vh] items-center justify-center gap-3 text-forest-800/70">
        <span role="status" className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('details.loading')}</span>
      </Container>
    );
  }
  if (state.status === 'notFound') {
    return wrap(<StateMessage icon={FileQuestion} title={t('details.notFound.title')} text={t('details.notFound.text')} action={<Button to="/dashboard?tab=needs" variant="outline">{t('edit.back')}</Button>} />);
  }
  if (state.status === 'error') {
    return wrap(
      <StateMessage tone="error" icon={TriangleAlert} title={t('details.error.title')} text={t('details.error.text')} detail={state.detail}
        action={<Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>{t('list.error.retry')}</Button>} />,
    );
  }

  const { need } = state;
  if (!user || user.id !== need.created_by) {
    return wrap(<StateMessage icon={Lock} title={t('edit.notOwner.title')} text={t('edit.notOwner.text')} action={<Button to={detailsPath} variant="outline">{t('edit.viewNeed')}</Button>} />);
  }
  if (need.status !== 'pending') {
    return wrap(<StateMessage icon={Lock} title={t('edit.locked.title')} text={t('edit.locked.text')} action={<Button to={detailsPath} variant="outline">{t('edit.viewNeed')}</Button>} />);
  }

  const defaultValues: NeedFormValues = {
    title: need.title,
    description: need.description,
    categoryId: need.categories?.id ?? '', // empty when the category is no longer listed: the user must pick one
    governorate: need.governorate,
    city: need.city,
  };
  const userId = user.id;

  const onSubmit = async (values: NeedFormValues, image: ImageChange): Promise<SubmitFailure | void> => {
    try {
      await saveNeedEdit({ need, values, image, userId });
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to save need:', err);
      return { key: errorKey(err), detail: errorDetail(err) };
    }
    navigate(detailsPath, { replace: true, state: { notice: 'updated' } });
  };

  return wrap(
    <>
      <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('edit.title')}</h1>
      <p className="mt-2 text-forest-800/70">{t('edit.subtitle')}</p>
      <NeedForm
        defaultValues={defaultValues}
        existingImagePath={need.image_path}
        notice={t('edit.reviewNote')}
        submitLabel={t('edit.submit')}
        submittingLabel={t('edit.submitting')}
        cancelLabel={t('edit.cancel')}
        onCancel={() => navigate(detailsPath)}
        onSubmit={onSubmit}
      />
    </>,
  );
}

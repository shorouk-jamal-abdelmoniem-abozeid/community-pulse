import { useState } from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { deleteOwnNeed } from '../../services/needsService';
import type { Need } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';
import Alert from '../ui/Alert';

interface OwnerNeedActionsProps {
  need: Pick<Need, 'id' | 'status' | 'created_by' | 'image_path'>;
  /** Called after the need was deleted (the parent navigates away or reloads its list). */
  onDeleted: () => void;
}

/**
 * "Edit" and "Delete" for the owner of a PENDING need, used on the details page and in the dashboard list.
 * Nothing is rendered for anyone else or for a need that is no longer pending. This is only convenience: the database
 * (RLS policies `needs_update_own_pending` / `needs_delete_own_pending` + migration 013 grants) is what really enforces it.
 */
export default function OwnerNeedActions({ need, onDeleted }: OwnerNeedActionsProps) {
  const { t } = useTranslation('needs');
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || user.id !== need.created_by || need.status !== 'pending') return null;
  const userId = user.id;

  async function remove() {
    if (!window.confirm(t('manage.confirmDelete'))) return;
    setBusy(true);
    setError(null);
    try {
      await deleteOwnNeed(need, userId);
      onDeleted(); // the parent leaves this page / reloads the list, so busy is not reset on purpose
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to delete need:', err);
      setError(`${t(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
      setBusy(false);
    }
  }

  const small = 'inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700';
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link to={`/needs/${need.id}/edit`} className={small}>
          <Pencil className="h-4 w-4" aria-hidden /> {t('manage.edit')}
        </Link>
        <button type="button" onClick={remove} disabled={busy} className={`${small} hover:!text-danger disabled:cursor-not-allowed disabled:opacity-60`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />} {busy ? t('manage.deleting') : t('manage.delete')}
        </button>
      </div>
      {error && <div className="mt-2"><Alert variant="error">{error}</Alert></div>}
    </div>
  );
}

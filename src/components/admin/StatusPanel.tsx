import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { REVIEW_STATUSES, type ReviewStatus } from '../../services/adminService';
import type { NeedStatus } from '../../types';
import Button from '../ui/Button';
import SelectField from '../ui/SelectField';
import TextAreaField from '../ui/TextAreaField';

/** Browser-side limit only. The database has no length check on admin_note (decided for Stage 2A). */
export const NOTE_MAX_LENGTH = 1000;

const PUBLIC_STATUSES: NeedStatus[] = ['approved', 'under_review', 'in_progress', 'resolved'];
const isPublic = (status: NeedStatus) => PUBLIC_STATUSES.includes(status);

interface StatusPanelProps {
  currentStatus: NeedStatus;
  currentNote: string | null;
  busy: boolean;
  /** Only the parts that changed are passed: `status` when a new status was chosen, `adminNote` when the note was edited (null = removed). */
  onSave: (changes: { status?: ReviewStatus; adminNote?: string | null }) => void;
}

/**
 * Admin form on the details page: pick a new status and/or edit the moderator note, then save both in one update.
 * The note is shown to the need's author (and to everyone once the need is public), so it is never "internal".
 * Mount it with a `key` that changes after a save so the form starts again from the saved values.
 */
export default function StatusPanel({ currentStatus, currentNote, busy, onSave }: StatusPanelProps) {
  const { t } = useTranslation('admin');
  const { t: tc } = useTranslation();
  const [target, setTarget] = useState<'' | ReviewStatus>(''); // "" = keep the current status
  const [note, setNote] = useState(currentNote ?? '');

  const nextNote = note.trim() || null;
  const noteChanged = nextNote !== ((currentNote ?? '').trim() || null);
  const dirty = target !== '' || noteChanged;

  let hint = t('statusPanel.hint.keep');
  if (target === 'rejected') hint = t('statusPanel.hint.rejected');
  else if (target) hint = isPublic(currentStatus) ? t('statusPanel.hint.publicStays') : t('statusPanel.hint.makesPublic');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!dirty || busy) return;
    if (target === 'rejected' && isPublic(currentStatus) && !window.confirm(t('statusPanel.confirmRejectPublic'))) return;
    onSave({
      ...(target ? { status: target } : {}),
      ...(noteChanged ? { adminNote: nextNote } : {}),
    });
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <SelectField
        label={t('statusPanel.statusLabel')}
        value={target}
        hint={hint}
        disabled={busy}
        onChange={(e) => setTarget(e.target.value as '' | ReviewStatus)}
      >
        <option value="">{t('statusPanel.keep', { status: tc(`status.${currentStatus}`) })}</option>
        {REVIEW_STATUSES.filter((s) => s !== currentStatus).map((s) => (
          <option key={s} value={s}>{tc(`status.${s}`)}</option>
        ))}
      </SelectField>

      <div>
        <TextAreaField
          label={t('statusPanel.noteLabel')}
          hint={t('statusPanel.noteHint')}
          value={note}
          maxLength={NOTE_MAX_LENGTH}
          rows={4}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="mt-1 text-end text-xs text-forest-800/60">
          <span dir="ltr">{note.length} / {NOTE_MAX_LENGTH}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!dirty || busy}>{busy ? t('statusPanel.saving') : t('statusPanel.save')}</Button>
      </div>
    </form>
  );
}

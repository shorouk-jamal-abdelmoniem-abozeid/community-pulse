import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { NeedStatus } from '../../types';
import Button from '../ui/Button';

interface ModerationButtonsProps {
  status: NeedStatus;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
}

/** Statuses an admin can approve from / reject from. Other statuses (in progress, resolved...) are handled in a later stage. */
export function canModerate(status: NeedStatus): boolean {
  return status === 'pending' || status === 'approved' || status === 'rejected';
}

/** Approve / Reject buttons. Only the buttons that make sense for the current status are shown. */
export default function ModerationButtons({ status, busy, onApprove, onReject }: ModerationButtonsProps) {
  const { t } = useTranslation('admin');
  const canApprove = status === 'pending' || status === 'rejected';
  const canReject = status === 'pending' || status === 'approved';

  return (
    <>
      {canApprove && (
        <Button onClick={onApprove} disabled={busy}>
          <CheckCircle2 className="h-4 w-4" aria-hidden /> {t('actions.approve')}
        </Button>
      )}
      {canReject && (
        <Button
          variant="outline"
          className="border-danger/30 text-danger hover:bg-danger/5"
          disabled={busy}
          onClick={() => {
            if (window.confirm(t('actions.confirmReject'))) onReject();
          }}
        >
          <XCircle className="h-4 w-4" aria-hidden /> {t('actions.reject')}
        </Button>
      )}
    </>
  );
}

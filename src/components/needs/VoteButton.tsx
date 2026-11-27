import { useEffect, useState } from 'react';
import { Loader2, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { VOTABLE_STATUSES, addVote, fetchVotesCount, hasVoted, removeVote } from '../../services/engagementService';
import type { NeedStatus } from '../../types';
import { cn } from '../../utils/cn';
import { errorDetail, errorKey } from '../../utils/errors';

interface VoteButtonProps {
  needId: string;
  status: NeedStatus;
  initialCount: number;
}

/** "Support this need" toggle with the vote count. Guests see the count and a login link instead of a button. */
export default function VoteButton({ needId, status, initialCount }: VoteButtonProps) {
  const { t } = useTranslation('needs');
  const { user, loading } = useAuth();
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setVoted(false);
      return;
    }
    let active = true;
    hasVoted(needId, userId)
      .then((v) => active && setVoted(v))
      .catch((err: unknown) => console.error('[Community Pulse] Failed to load vote state:', err));
    return () => {
      active = false;
    };
  }, [needId, userId]);

  async function toggle() {
    if (!userId || busy) return;
    const next = !voted;
    setBusy(true);
    setError(null);
    setVoted(next); // update the UI immediately, undone below if the database refuses
    setCount((c) => Math.max(c + (next ? 1 : -1), 0));
    try {
      await (next ? addVote(needId, userId) : removeVote(needId, userId));
      setCount(await fetchVotesCount(needId)); // replace the guess with the real number from the database
    } catch (err: unknown) {
      console.error('[Community Pulse] Vote failed:', err);
      setVoted(!next);
      setCount((c) => Math.max(c + (next ? -1 : 1), 0));
      setError(`${t(errorKey(err))}${import.meta.env.DEV ? ` (${errorDetail(err)})` : ''}`);
    } finally {
      setBusy(false);
    }
  }

  const canVote = VOTABLE_STATUSES.includes(status);
  const base = 'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors duration-200';

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {!canVote ? null : loading ? null : user ? (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={voted}
            className={cn(base, 'disabled:cursor-not-allowed disabled:opacity-60', voted ? 'bg-accent-700 text-white hover:bg-accent-500' : 'border border-forest-800/25 text-forest-800 hover:bg-forest-800/5')}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ThumbsUp className="h-4 w-4" aria-hidden />}
            {voted ? t('vote.supported') : t('vote.support')}
          </button>
        ) : (
          <Link to="/login" state={{ from: `/needs/${needId}` }} className={cn(base, 'border border-forest-800/25 text-forest-800 hover:bg-forest-800/5')}>
            <ThumbsUp className="h-4 w-4" aria-hidden /> {t('vote.loginToSupport')}
          </Link>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800/70" aria-live="polite">
          <ThumbsUp className="h-4 w-4 text-accent-700" aria-hidden /> {t('vote.count', { count })}
        </span>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

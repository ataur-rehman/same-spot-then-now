import { useState } from 'react';
import { isAdmin, type SignedInUser } from '../auth';
import { isApiConfigured } from '../config';
import { approvePair, rejectPair } from '../lib/api';
import type { Pair, PairStatus } from '../types';

interface AdminQueueProps {
  pairs: Pair[];
  user: SignedInUser | null;
  onChanged: (pair: Pair) => void;
}

type Tab = PairStatus;

export default function AdminQueue({
  pairs,
  user,
  onChanged,
}: AdminQueueProps) {
  // The server enforces this too (403 for non-Admins); the UI only hides
  // the buttons so a normal user does not hit that error.
  const canDecide = !isApiConfigured || isAdmin(user);
  const [tab, setTab] = useState<Tab>('pending');
  const [error, setError] = useState('');
  const [actingId, setActingId] = useState('');

  const counts: Record<Tab, number> = {
    pending: pairs.filter((pair) => pair.status === 'pending').length,
    approved: pairs.filter((pair) => pair.status === 'approved').length,
    rejected: pairs.filter((pair) => pair.status === 'rejected').length,
  };
  const shown = pairs.filter((pair) => pair.status === tab);

  const handleDecision = async (pair: Pair, decision: 'approve' | 'reject') => {
    setError('');
    setActingId(pair.id);
    try {
      const updated =
        decision === 'approve'
          ? await approvePair(pair.id)
          : await rejectPair(pair.id);
      onChanged(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed.');
    } finally {
      setActingId('');
    }
  };

  // Non-admins never see the queue (live mode): no list, no counts. The
  // API also only returns approved pairs plus the caller's own to them.
  if (!canDecide) {
    return (
      <section className="section fade-up">
        <div className="page-head">
          <p className="eyebrow">Review</p>
          <h2>Admin only</h2>
          <p className="lede">
            {user
              ? 'This area is for members of the Admins group, who approve or reject submitted pairs.'
              : 'Sign in with Google with an Admin account to review submitted pairs.'}
          </p>
        </div>
        <a className="button button-secondary" href="#/browse">
          Browse approved pairs
        </a>
      </section>
    );
  }

  return (
    <section className="section fade-up">
      <div className="page-head">
        <p className="eyebrow">Review</p>
        <h2>Admin queue</h2>
        <p className="lede">
          Review submitted pairs. Approving publishes a pair to Browse;
          rejecting keeps it out of the public gallery.
          {!isApiConfigured && ' Decisions work locally in demo mode.'}
        </p>
      </div>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="tabs" role="tablist" aria-label="Filter queue by status">
        {(['pending', 'approved', 'rejected'] as Tab[]).map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={tab === status}
            className={tab === status ? 'tab active' : 'tab'}
            onClick={() => setTab(status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
            <span className="count num">{counts[status]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="empty">No {tab} pairs.</p>
      ) : (
        <div className="queue-list">
          {shown.map((pair) => (
            <div className="queue-row" key={pair.id}>
              <div className="queue-thumb">
                <img
                  src={pair.nowPhotoUrl}
                  alt={`${pair.place} in ${pair.newYear}`}
                />
              </div>
              <div>
                <p className="queue-title">{pair.title}</p>
                <p className="queue-meta">
                  {pair.place} ·{' '}
                  <span className="then-year num">{pair.oldYear}</span> →{' '}
                  <span className="num">{pair.newYear}</span> · by{' '}
                  {pair.submittedBy}
                </p>
                <p className="queue-story">{pair.story}</p>
              </div>
              <div className="queue-actions">
                <span className={`status-pill ${pair.status}`}>
                  {pair.status}
                </span>
                {pair.status === 'pending' && canDecide && (
                  <>
                    <button
                      className="button button-small"
                      type="button"
                      disabled={actingId === pair.id}
                      onClick={() => void handleDecision(pair, 'approve')}
                    >
                      Approve
                    </button>
                    <button
                      className="button button-danger button-small"
                      type="button"
                      disabled={actingId === pair.id}
                      onClick={() => void handleDecision(pair, 'reject')}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MemberWithRelations, Rank } from '@/lib/types/database';
import { composeName } from '@/lib/utils/nameUtils';

interface QuickPromoteModalProps {
  member: MemberWithRelations;
  ranks: Rank[];
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  background: 'var(--color-black)',
  border: '1px solid var(--color-dim)',
  color: 'var(--color-white)',
  fontFamily: 'var(--font-mono)',
  fontSize: '13px',
  borderRadius: 0,
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '9px',
  color: 'var(--color-fader)',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  display: 'block',
  marginBottom: 6,
};

export default function QuickPromoteModal({
  member,
  ranks,
  open,
  onClose,
  onSuccess,
}: QuickPromoteModalProps) {
  const currentOrderIndex = member.rank?.order_index ?? -1;

  const eligibleRanks = ranks.filter((r) =>
    currentOrderIndex === -1 ? true : r.order_index > currentOrderIndex
  );

  const [selectedRankId, setSelectedRankId] = React.useState<string>(
    eligibleRanks[0]?.id ?? ''
  );
  const [notes, setNotes] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Reset when modal opens or member changes
  React.useEffect(() => {
    if (open) {
      setSelectedRankId(eligibleRanks[0]?.id ?? '');
      setNotes('');
      setError(null);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, member.id]);

  const memberTitle = composeName(member.rank?.name ?? '', member.display_name);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRankId) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          member_id: member.id,
          to_rank_id: selectedRankId,
          change_type: 'promotion',
          notes: notes.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? `Request failed (${res.status})`);
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        style={{
          background: 'var(--color-mid)',
          border: '1px solid var(--color-dim)',
          borderRadius: 0,
          maxWidth: 460,
          padding: 24,
        }}
      >
        <DialogHeader>
          <DialogTitle
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '20px',
              color: 'var(--color-white)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}
          >
            Promote {memberTitle}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Rank selector */}
          <div>
            <label style={labelStyle}>Promote to Rank</label>
            {eligibleRanks.length === 0 ? (
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: 'var(--color-fade)',
                  margin: 0,
                }}
              >
                No higher ranks available.
              </p>
            ) : (
              <select
                value={selectedRankId}
                onChange={(e) => setSelectedRankId(e.target.value)}
                required
                style={inputStyle}
              >
                {eligibleRanks.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Notes */}
          <div>
            <label style={labelStyle}>Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Reason for promotion..."
              style={{
                ...inputStyle,
                resize: 'vertical',
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
              }}
            />
          </div>

          {/* Error */}
          {error && (
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--color-red)',
                margin: 0,
              }}
            >
              {error}
            </p>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '8px 16px',
                background: 'transparent',
                border: '1px solid var(--color-dim)',
                color: 'var(--color-fade)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                cursor: loading ? 'not-allowed' : 'pointer',
                borderRadius: 0,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || eligibleRanks.length === 0}
              style={{
                padding: '8px 20px',
                background: loading ? 'var(--color-dim)' : 'var(--color-red)',
                border: '1px solid transparent',
                color: 'var(--color-white)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                cursor: loading || eligibleRanks.length === 0 ? 'not-allowed' : 'pointer',
                borderRadius: 0,
                opacity: loading || eligibleRanks.length === 0 ? 0.6 : 1,
                transition: 'opacity 150ms ease',
              }}
            >
              {loading ? 'Promoting...' : 'Confirm Promotion'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

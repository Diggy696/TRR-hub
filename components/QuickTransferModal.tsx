'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MemberWithRelations, Company } from '@/lib/types/database';

interface QuickTransferModalProps {
  member: MemberWithRelations;
  companies: Company[];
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

export default function QuickTransferModal({
  member,
  companies,
  open,
  onClose,
  onSuccess,
}: QuickTransferModalProps) {
  const currentCompanyId = member.company?.id ?? null;

  const availableCompanies = companies.filter((c) => c.id !== currentCompanyId);

  const [selectedCompanyId, setSelectedCompanyId] = React.useState<string>(
    availableCompanies[0]?.id ?? ''
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setSelectedCompanyId(availableCompanies[0]?.id ?? '');
      setError(null);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, member.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCompanyId) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: member.id,
          company_id: selectedCompanyId,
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
          maxWidth: 420,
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
            Transfer {member.display_name}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Current company */}
          <div>
            <span style={labelStyle}>Current Company</span>
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                color: 'var(--color-fade)',
                padding: '6px 0',
              }}
            >
              {member.company?.name ?? 'Unassigned'}
            </p>
          </div>

          {/* New company selector */}
          <div>
            <label style={labelStyle}>Transfer To</label>
            {availableCompanies.length === 0 ? (
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: 'var(--color-fade)',
                  margin: 0,
                }}
              >
                No other companies available.
              </p>
            ) : (
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                required
                style={inputStyle}
              >
                {availableCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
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
              disabled={loading || availableCompanies.length === 0}
              style={{
                padding: '8px 20px',
                background: loading ? 'var(--color-dim)' : 'var(--color-red)',
                border: '1px solid transparent',
                color: 'var(--color-white)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                cursor: loading || availableCompanies.length === 0 ? 'not-allowed' : 'pointer',
                borderRadius: 0,
                opacity: loading || availableCompanies.length === 0 ? 0.6 : 1,
                transition: 'opacity 150ms ease',
              }}
            >
              {loading ? 'Transferring...' : 'Confirm Transfer'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

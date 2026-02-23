'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { createBrowserClient } from '@/lib/supabase/client';

interface EventRequestModalProps {
  open: boolean;
  onClose: () => void;
  memberid: string | null;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  background: 'var(--color-black)',
  border: '1px solid var(--color-dim)',
  color: 'var(--color-white)',
  fontFamily: 'var(--font-body)',
  fontSize: '13px',
  borderRadius: 0,
  outline: 'none',
  boxSizing: 'border-box',
  resize: 'vertical',
};

export default function EventRequestModal({ open, onClose, memberid }: EventRequestModalProps) {
  const [description, setDescription] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (open) {
      setDescription('');
      setError(null);
      setSuccess(false);
      setLoading(false);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createBrowserClient();

      const { error: dbError } = await supabase.from('event_requests').insert({
        description: trimmed,
        requested_by_member_id: memberid ?? undefined,
      });

      if (dbError) throw new Error(dbError.message);

      setSuccess(true);
      timerRef.current = setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !loading) onClose(); }}>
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
            Request an Event
          </DialogTitle>
        </DialogHeader>

        {success ? (
          <div
            style={{
              marginTop: 24,
              padding: '16px',
              border: '1px solid var(--color-dim)',
              background: 'rgba(185, 28, 28, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--color-red)',
                textTransform: 'uppercase',
                letterSpacing: '0.10em',
              }}
            >
              Request Submitted
            </span>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                color: 'var(--color-fade)',
              }}
            >
              An admin will review your request shortly. This window will close automatically.
            </span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {/* Body text */}
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                color: 'var(--color-fade)',
                lineHeight: 1.5,
              }}
            >
              Don&apos;t see your event? Describe it below and an admin will add it.
            </p>

            {/* Description */}
            <div>
              <label
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9px',
                  color: 'var(--color-fader)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'block',
                  marginBottom: 6,
                }}
              >
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
                minLength={10}
                placeholder="Event name, date, region, approximate time..."
                style={inputStyle}
              />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9px',
                  color:
                    description.trim().length > 0 && description.trim().length < 10
                      ? 'var(--color-red)'
                      : 'var(--color-fader)',
                  display: 'block',
                  marginTop: 4,
                }}
              >
                {description.trim().length} / 10 min chars
              </span>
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
                disabled={loading}
                style={{
                  padding: '8px 20px',
                  background: loading ? 'var(--color-dim)' : 'var(--color-red)',
                  border: '1px solid transparent',
                  color: 'var(--color-white)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  borderRadius: 0,
                  opacity: loading ? 0.6 : 1,
                  transition: 'opacity 150ms ease',
                }}
              >
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

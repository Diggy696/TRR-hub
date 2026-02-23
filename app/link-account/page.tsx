'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { composeName } from '@/lib/utils/nameUtils';

interface Rank {
  id: string;
  name: string;
}

interface Member {
  id: string;
  display_name: string;
  rank: Rank | null;
}

interface Session {
  user: {
    id: string;
    app_metadata?: { provider?: string };
    user_metadata?: { full_name?: string; name?: string; preferred_username?: string };
  };
}

export default function LinkAccountPage() {
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [session, setSession] = useState<Session | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkLoading, setLinkLoading] = useState(false);

  // Load session and unlinked members
  useEffect(() => {
    async function init() {
      const { data: { session: s } } = await supabase.auth.getSession();

      if (!s) {
        router.replace('/login');
        return;
      }

      setSession(s as Session);

      const { data, error } = await supabase
        .from('members')
        .select('id, display_name, rank:rank_id(id, name)')
        .eq('is_active', true)
        .is('auth_user_id', null)
        .order('display_name', { ascending: true });

      if (error) {
        console.error('[link-account] fetch members error:', error);
      } else {
        setMembers((data ?? []) as Member[]);
      }

      setLoading(false);
    }

    init();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return members;
    return members.filter((m) => {
      const name = composeName(m.rank?.name ?? null, m.display_name).toLowerCase();
      return name.includes(q);
    });
  }, [members, search]);

  function handleSelect(member: Member) {
    setSelectedMember(member);
    setConfirming(true);
    setLinkError(null);
  }

  function handleCancel() {
    setSelectedMember(null);
    setConfirming(false);
    setLinkError(null);
  }

  async function handleConfirm() {
    if (!selectedMember || !session) return;

    setLinkLoading(true);
    setLinkError(null);

    const provider = session.user.app_metadata?.provider;
    const discordUsername =
      provider === 'discord'
        ? (session.user.user_metadata?.preferred_username ??
           session.user.user_metadata?.full_name ??
           session.user.user_metadata?.name ??
           null)
        : null;

    const body: Record<string, unknown> = {
      id: selectedMember.id,
      auth_user_id: session.user.id,
      auth_method: provider ?? 'email',
    };

    if (discordUsername) {
      body.discord_username = discordUsername;
    }

    const res = await fetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setLinkError(json.error ?? 'Failed to link account. Please try again.');
      setLinkLoading(false);
      return;
    }

    router.push('/submit');
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <p style={styles.loadingText}>LOADING...</p>
      </div>
    );
  }

  const displayName = selectedMember
    ? composeName(selectedMember.rank?.name ?? null, selectedMember.display_name)
    : '';

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>LINK YOUR ACCOUNT</h1>
        <p style={styles.subtitle}>
          Select your name from the roster to link your login to your member record.
        </p>

        <input
          type="text"
          placeholder="Search by name or rank..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
          autoFocus
        />

        <div style={styles.listContainer}>
          {filtered.length === 0 ? (
            <p style={styles.emptyText}>No members found.</p>
          ) : (
            filtered.map((m) => (
              <button
                key={m.id}
                onClick={() => handleSelect(m)}
                style={styles.memberRow}
              >
                {composeName(m.rank?.name ?? null, m.display_name)}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Confirmation dialog */}
      {confirming && selectedMember && (
        <div style={styles.overlay}>
          <div style={styles.dialog}>
            <h2 style={styles.dialogTitle}>CONFIRM LINK</h2>
            <p style={styles.dialogBody}>
              Link your account to <strong style={{ color: 'var(--color-white)' }}>{displayName}</strong>?
              This cannot be undone without admin assistance.
            </p>

            {linkError && (
              <p style={styles.fieldError}>{linkError}</p>
            )}

            <div style={styles.dialogActions}>
              <button
                onClick={handleCancel}
                disabled={linkLoading}
                style={{
                  ...styles.cancelButton,
                  opacity: linkLoading ? 0.5 : 1,
                  cursor: linkLoading ? 'not-allowed' : 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                onClick={handleConfirm}
                disabled={linkLoading}
                style={{
                  ...styles.confirmButton,
                  opacity: linkLoading ? 0.5 : 1,
                  cursor: linkLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {linkLoading ? 'LINKING...' : 'CONFIRM'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--color-black)',
    padding: '24px',
    position: 'relative',
  },
  loadingText: {
    fontFamily: 'var(--font-mono)',
    color: 'var(--color-fade)',
    fontSize: '14px',
  },
  card: {
    width: '100%',
    maxWidth: '480px',
    backgroundColor: 'var(--color-mid)',
    border: '1px solid var(--color-dim)',
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: '32px',
    color: 'var(--color-white)',
    margin: 0,
    letterSpacing: '0.05em',
  },
  subtitle: {
    fontFamily: 'var(--font-body)',
    fontSize: '14px',
    color: 'var(--color-fade)',
    margin: 0,
  },
  searchInput: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: 'var(--color-black)',
    border: '1px solid var(--color-dim)',
    color: 'var(--color-white)',
    fontFamily: 'var(--font-mono)',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  listContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    maxHeight: '320px',
    overflowY: 'auto',
  },
  memberRow: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: 'var(--color-black)',
    border: '1px solid transparent',
    color: 'var(--color-white)',
    fontFamily: 'var(--font-mono)',
    fontSize: '14px',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'border-color 0.1s, background-color 0.1s',
  },
  emptyText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
    color: 'var(--color-fader)',
    padding: '12px 0',
    margin: 0,
    textAlign: 'center',
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    zIndex: 50,
  },
  dialog: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: 'var(--color-mid)',
    border: '1px solid var(--color-dim)',
    padding: '28px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  dialogTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '24px',
    color: 'var(--color-white)',
    margin: 0,
    letterSpacing: '0.05em',
  },
  dialogBody: {
    fontFamily: 'var(--font-body)',
    fontSize: '14px',
    color: 'var(--color-fade)',
    margin: 0,
    lineHeight: '1.5',
  },
  fieldError: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--color-red)',
    margin: 0,
  },
  dialogActions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
  },
  cancelButton: {
    padding: '9px 20px',
    backgroundColor: 'transparent',
    border: '1px solid var(--color-dim)',
    color: 'var(--color-fade)',
    fontFamily: 'var(--font-display)',
    fontSize: '16px',
    letterSpacing: '0.05em',
    transition: 'opacity 0.15s',
  },
  confirmButton: {
    padding: '9px 20px',
    backgroundColor: 'var(--color-red)',
    border: 'none',
    color: 'var(--color-white)',
    fontFamily: 'var(--font-display)',
    fontSize: '16px',
    letterSpacing: '0.05em',
    transition: 'opacity 0.15s',
  },
};

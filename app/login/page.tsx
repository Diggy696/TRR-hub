'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';

const ERROR_MESSAGES: Record<string, string> = {
  not_in_server: 'You must be a member of the Discord server.',
  inactive: 'Your account is inactive. Contact an admin.',
};

export default function LoginPage() {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');
  const errorMessage = errorParam ? (ERROR_MESSAGES[errorParam] ?? 'An unexpected error occurred.') : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [discordLoading, setDiscordLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleDiscordSignIn() {
    setDiscordLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: window.location.origin + '/auth/callback',
      },
    });
    if (error) {
      setEmailError(error.message);
      setDiscordLoading(false);
    }
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setEmailError(null);
    setEmailLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setEmailError(error.message);
    }
    setEmailLoading(false);
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>SIGN IN</h1>

        {errorMessage && (
          <div style={styles.errorBanner}>
            {errorMessage}
          </div>
        )}

        {/* Discord OAuth */}
        <button
          onClick={handleDiscordSignIn}
          disabled={discordLoading || emailLoading}
          style={{
            ...styles.discordButton,
            opacity: discordLoading || emailLoading ? 0.6 : 1,
            cursor: discordLoading || emailLoading ? 'not-allowed' : 'pointer',
          }}
        >
          {discordLoading ? 'REDIRECTING...' : 'CONTINUE WITH DISCORD'}
        </button>

        <div style={styles.divider}>
          <span style={styles.dividerLine} />
          <span style={styles.dividerText}>OR</span>
          <span style={styles.dividerLine} />
        </div>

        {/* Email / Password */}
        <form onSubmit={handleEmailSignIn} style={styles.form}>
          <label style={styles.label} htmlFor="email">EMAIL</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            placeholder="you@example.com"
          />

          <label style={styles.label} htmlFor="password">PASSWORD</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            placeholder="••••••••"
          />

          {emailError && (
            <p style={styles.fieldError}>{emailError}</p>
          )}

          <button
            type="submit"
            disabled={emailLoading || discordLoading}
            style={{
              ...styles.emailButton,
              opacity: emailLoading || discordLoading ? 0.6 : 1,
              cursor: emailLoading || discordLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {emailLoading ? 'SIGNING IN...' : 'SIGN IN WITH EMAIL'}
          </button>
        </form>

        <a
          href="mailto:admin@royalrangersregiment.com"
          style={styles.forgotLink}
        >
          Forgot your password?
        </a>
      </div>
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
  },
  card: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: 'var(--color-mid)',
    border: '1px solid var(--color-dim)',
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: '36px',
    color: 'var(--color-white)',
    margin: 0,
    letterSpacing: '0.05em',
  },
  errorBanner: {
    backgroundColor: 'rgba(185, 28, 28, 0.15)',
    border: '1px solid var(--color-red)',
    color: 'var(--color-red)',
    padding: '10px 14px',
    fontFamily: 'var(--font-mono)',
    fontSize: '13px',
  },
  discordButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: 'var(--color-red)',
    color: 'var(--color-white)',
    border: 'none',
    fontFamily: 'var(--font-display)',
    fontSize: '18px',
    letterSpacing: '0.05em',
    transition: 'opacity 0.15s',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: 'var(--color-dim)',
    display: 'block',
  },
  dividerText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--color-fader)',
    letterSpacing: '0.1em',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--color-fade)',
    letterSpacing: '0.08em',
    marginTop: '4px',
  },
  input: {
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
  fieldError: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--color-red)',
    margin: '0',
  },
  emailButton: {
    width: '100%',
    padding: '11px',
    backgroundColor: 'var(--color-dim)',
    color: 'var(--color-white)',
    border: '1px solid var(--color-fader)',
    fontFamily: 'var(--font-display)',
    fontSize: '17px',
    letterSpacing: '0.05em',
    marginTop: '4px',
    transition: 'opacity 0.15s',
  },
  forgotLink: {
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    color: 'var(--color-fade)',
    textDecoration: 'underline',
    textAlign: 'center',
    marginTop: '4px',
  },
};

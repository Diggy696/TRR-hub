'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import type { Session } from '@supabase/supabase-js'
import type { MemberWithRelations } from '@/lib/types/database'
import { composeName } from '@/lib/utils/nameUtils'

const NAV_LINKS = [
  { href: '/',            label: 'Home' },
  { href: '/events',      label: 'Events' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/submit',      label: 'Submit' },
  { href: '/members',     label: 'Roster' },
  { href: '/stats',       label: 'Stats' },
]

export default function Header() {
  const pathname = usePathname()
  const router   = useRouter()

  const [session,     setSession]     = useState<Session | null>(null)
  const [member,      setMember]      = useState<MemberWithRelations | null>(null)
  const [drawerOpen,  setDrawerOpen]  = useState(false)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) void fetchMember(session.user.id)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (s) void fetchMember(s.user.id)
      else   setMember(null)
    })
    return () => subscription.unsubscribe()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchMember(userId: string) {
    const { data } = await supabase
      .from('members')
      .select('*, rank:ranks(*), company:companies(*)')
      .eq('auth_user_id', userId)
      .single()
    setMember(data as MemberWithRelations | null)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const isAdmin  = member?.is_admin ?? false
  const allLinks = isAdmin
    ? [...NAV_LINKS, { href: '/admin', label: 'Admin' }]
    : NAV_LINKS

  const linkStyle = (href: string): React.CSSProperties => {
    const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
    return {
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      padding: '0 14px',
      fontFamily: 'var(--font-mono, "DM Mono", monospace)',
      fontSize: '11px',
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      textDecoration: 'none',
      color: isActive ? 'var(--color-white)' : 'var(--color-fade)',
      borderBottom: isActive ? '2px solid var(--color-red)' : '2px solid transparent',
      transition: 'color 0.1s, border-color 0.1s',
    }
  }

  const drawerLinkStyle = (href: string): React.CSSProperties => {
    const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
    return {
      display: 'block',
      padding: '14px 20px',
      fontFamily: 'var(--font-mono, "DM Mono", monospace)',
      fontSize: '12px',
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      textDecoration: 'none',
      color: isActive ? 'var(--color-white)' : 'var(--color-fade)',
      borderLeft: isActive ? '3px solid var(--color-red)' : '3px solid transparent',
      background: isActive ? 'var(--color-mid)' : 'transparent',
    }
  }

  return (
    <>
      <header
        style={{
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          background: 'var(--color-black)',
          borderBottom: '1px solid var(--color-dim)',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        {/* Brand */}
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '0 20px',
            height: '100%',
            background: 'var(--color-red)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
              fontSize: '28px',
              color: 'var(--color-white)',
              letterSpacing: '0.05em',
              lineHeight: 1,
            }}
          >
            TRR
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono, "DM Mono", monospace)',
              fontSize: '9px',
              color: 'rgba(255,255,255,0.7)',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              lineHeight: 1.3,
              maxWidth: '80px',
            }}
          >
            Royal Rangers
          </span>
        </Link>

        {/* Desktop nav — hidden on mobile */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            height: '100%',
            flex: 1,
            padding: '0 8px',
          }}
          className="hidden md:flex"
        >
          {allLinks.map(link => (
            <Link key={link.href} href={link.href} style={linkStyle(link.href)}>
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop right area */}
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 20px', marginLeft: 'auto' }}
          className="hidden md:flex"
        >
          {session ? (
            <>
              {member && (
                <Link
                  href="/profile"
                  style={{
                    fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                    fontSize: '11px',
                    letterSpacing: '0.08em',
                    color: 'var(--color-white)',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {composeName(member.rank?.name ?? '', member.display_name)}
                </Link>
              )}
              <button
                onClick={() => void handleSignOut()}
                style={{
                  fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                  fontSize: '10px',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--color-fade)',
                  background: 'none',
                  border: '1px solid var(--color-dim)',
                  padding: '6px 12px',
                  cursor: 'pointer',
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              style={{
                fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                fontSize: '10px',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--color-white)',
                background: 'var(--color-red)',
                padding: '8px 16px',
                textDecoration: 'none',
                display: 'inline-block',
              }}
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden"
          onClick={() => setDrawerOpen(true)}
          style={{
            marginLeft: 'auto',
            marginRight: '16px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px',
            color: 'var(--color-white)',
          }}
          aria-label="Open menu"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <rect x="0" y="2"  width="20" height="2" />
            <rect x="0" y="9"  width="20" height="2" />
            <rect x="0" y="16" width="20" height="2" />
          </svg>
        </button>
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex' }}>
          {/* Backdrop */}
          <div
            style={{ flex: 1, background: 'rgba(0,0,0,0.7)' }}
            onClick={() => setDrawerOpen(false)}
          />

          {/* Panel (right side) */}
          <div
            style={{
              width: '280px',
              height: '100%',
              background: 'var(--color-black)',
              borderLeft: '1px solid var(--color-dim)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Drawer header */}
            <div
              style={{
                height: '60px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 20px',
                borderBottom: '1px solid var(--color-dim)',
                background: 'var(--color-red)',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
                  fontSize: '24px',
                  color: 'var(--color-white)',
                  letterSpacing: '0.05em',
                }}
              >
                TRR
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-white)', padding: '4px' }}
                aria-label="Close menu"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="2" y1="2" x2="14" y2="14" />
                  <line x1="14" y1="2" x2="2" y2="14" />
                </svg>
              </button>
            </div>

            {/* Links */}
            <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
              {allLinks.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={drawerLinkStyle(link.href)}
                  onClick={() => setDrawerOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Auth */}
            <div style={{ padding: '20px', borderTop: '1px solid var(--color-dim)', flexShrink: 0 }}>
              {session ? (
                <>
                  {member && (
                    <div
                      style={{
                        fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                        fontSize: '11px',
                        color: 'var(--color-white)',
                        marginBottom: '12px',
                      }}
                    >
                      {composeName(member.rank?.name ?? '', member.display_name)}
                    </div>
                  )}
                  <button
                    onClick={() => { setDrawerOpen(false); void handleSignOut() }}
                    style={{
                      width: '100%',
                      fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                      fontSize: '10px',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--color-fade)',
                      background: 'none',
                      border: '1px solid var(--color-dim)',
                      padding: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                    fontSize: '10px',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--color-white)',
                    background: 'var(--color-red)',
                    padding: '12px',
                    textDecoration: 'none',
                  }}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

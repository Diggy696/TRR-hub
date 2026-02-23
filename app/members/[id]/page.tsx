import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import type { KillEntryWithRelations, PromotionWithRelations } from '@/lib/types/database'
import { composeName } from '@/lib/utils/nameUtils'

interface PageProps {
  params: { id: string }
}

export const revalidate = 60

export default async function MemberPage({ params }: PageProps) {
  const supabase = createServerClient()

  const [
    { data: member },
    { data: killEntriesRaw },
    { data: promotionsRaw },
    { data: allKillEntriesRaw },
    { data: session },
  ] = await Promise.all([
    supabase
      .from('members')
      .select('*, rank:ranks(*), company:companies(*)')
      .eq('id', params.id)
      .single(),
    supabase
      .from('kill_entries')
      .select('*, event:events(*)')
      .eq('member_id', params.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('promotions')
      .select('*, from_rank:ranks!promotions_from_rank_id_fkey(*), to_rank:ranks!promotions_to_rank_id_fkey(*)')
      .eq('member_id', params.id)
      .order('promotion_date', { ascending: false }),
    supabase
      .from('kill_entries')
      .select('kills, member_id'),
    supabase.auth.getSession(),
  ])

  if (!member) notFound()

  // Compute all-time stats
  const myEntries       = (killEntriesRaw ?? []) as KillEntryWithRelations[]
  const totalKills      = myEntries.reduce((s, e) => s + e.kills, 0)
  const eventsAttended  = myEntries.length
  const killsPerEvent   = eventsAttended > 0 ? +(totalKills / eventsAttended).toFixed(1) : 0

  // Leaderboard rank (all-time)
  const killsByMember: Record<string, number> = {}
  for (const e of (allKillEntriesRaw ?? [])) {
    const id = (e as any).member_id as string
    killsByMember[id] = (killsByMember[id] ?? 0) + (e as any).kills
  }
  const sorted        = Object.entries(killsByMember).sort((a, b) => b[1] - a[1])
  const leaderboardRank = sorted.findIndex(([id]) => id === params.id) + 1

  // Is this the viewer's own profile?
  const { data: { session: sess } } = await supabase.auth.getSession()
  const { data: viewerMember }      = sess
    ? await supabase.from('members').select('id').eq('auth_user_id', sess.user.id).single()
    : { data: null }
  const isOwnProfile = viewerMember?.id === params.id

  const m = member as any

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '900px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>

        {/* Own profile banner */}
        {isOwnProfile && (
          <div style={{ background: 'var(--color-red)', padding: '10px 16px', marginBottom: '24px', fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '11px', color: 'var(--color-white)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            ◆ This is your profile
          </div>
        )}

        {/* Former member banner */}
        {!m.is_active && (
          <div style={{ background: 'var(--color-dim)', padding: '10px 16px', marginBottom: '24px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Former Member
          </div>
        )}

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1
            style={{
              fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
              fontSize: 'clamp(32px, 5vw, 56px)',
              color: 'var(--color-white)',
              letterSpacing: '0.05em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            {composeName(m.rank?.name ?? '', m.display_name as string)}
          </h1>
          <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
            {m.rank && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.12em', padding: '4px 10px', background: 'var(--color-red)', color: 'var(--color-white)', textTransform: 'uppercase' }}>
                {m.rank.name}
              </span>
            )}
            {m.company && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.12em', padding: '4px 10px', background: 'var(--color-dim)', color: 'var(--color-white)', textTransform: 'uppercase' }}>
                {m.company.name}
              </span>
            )}
          </div>
          {m.join_date && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fader)', marginTop: '8px', letterSpacing: '0.08em' }}>
              Joined {new Date(m.join_date as string).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>

        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '32px' }}>
          {[
            { label: 'Total Kills',    value: totalKills.toString() },
            { label: 'Events',         value: eventsAttended.toString() },
            { label: 'Kills / Event',  value: killsPerEvent.toFixed(1) },
            { label: 'Regiment Rank',  value: leaderboardRank > 0 ? `#${leaderboardRank}` : '—' },
          ].map(({ label, value }) => (
            <div key={label} style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--color-fader)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '6px' }}>{label}</div>
              <div style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '32px', color: 'var(--color-white)', lineHeight: 1, letterSpacing: '0.03em' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Kill history */}
        <h2 className="sec-head" style={{ marginBottom: '16px' }}>Kill History</h2>
        <div style={{ marginBottom: '32px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Event', 'Date', 'Kills'].map(col => (
                  <th key={col} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--color-fader)', padding: '10px 12px', textAlign: col === 'Kills' ? 'right' : 'left', background: 'var(--color-mid)', borderBottom: '1px solid var(--color-dim)' }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {myEntries.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: '24px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>No kill entries yet.</td>
                </tr>
              ) : myEntries.map(ke => (
                <tr key={ke.id}>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-body, "DM Sans", sans-serif)', fontSize: '13px', color: 'var(--color-white)', borderBottom: '1px solid var(--color-dim)' }}>
                    {(ke.event as any)?.name ?? '—'}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }}>
                    {ke.event ? new Date((ke.event as any).event_date as string).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '20px', color: 'var(--color-white)', textAlign: 'right', borderBottom: '1px solid var(--color-dim)', letterSpacing: '0.03em' }}>
                    {ke.kills}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rank history */}
        {(promotionsRaw ?? []).length > 0 && (
          <>
            <h2 className="sec-head" style={{ marginBottom: '16px' }}>Rank History</h2>
            <div>
              {(promotionsRaw as PromotionWithRelations[]).map(p => (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '16px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-dim)' }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-white)' }}>
                      {p.from_rank?.name ?? '—'} → {p.to_rank?.name ?? '—'}
                    </span>
                    {p.notes && (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fader)', marginTop: '2px' }}>{p.notes}</div>
                    )}
                  </div>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em', textTransform: 'uppercase',
                    padding: '3px 8px',
                    background: p.change_type === 'promotion' ? 'rgba(185,28,28,0.2)' : p.change_type === 'demotion' ? 'rgba(100,100,100,0.2)' : 'var(--color-dim)',
                    color: p.change_type === 'promotion' ? 'var(--color-red)' : 'var(--color-fade)',
                  }}>
                    {p.change_type}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fader)', whiteSpace: 'nowrap' }}>
                    {p.promotion_date ? new Date(p.promotion_date).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

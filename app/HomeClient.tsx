'use client'

import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { LeaderboardEntry, CompanyStats, Event, Announcement } from '@/lib/types/database'
import LeaderboardTable from '@/components/LeaderboardTable'
import CompanyCard from '@/components/CompanyCard'
import EventList from '@/components/EventList'
import AnnouncementCard from '@/components/AnnouncementCard'
import { SkeletonLeaderboardRow } from '@/components/SkeletonCard'

interface HomeClientProps {
  leaderboardEntries: LeaderboardEntry[]
  companyStats:       CompanyStats[]
  recentEvents:       Event[]
  announcements:      Announcement[]
  totalKills:         number
  establishedAt:      string | null
  weekStartStr:       string
}

export default function HomeClient({
  leaderboardEntries: initial,
  companyStats,
  recentEvents,
  announcements,
  totalKills,
  establishedAt,
  weekStartStr,
}: HomeClientProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>(initial)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const rebuildLeaderboard = useCallback(async () => {
    const { data } = await supabase
      .from('kill_entries')
      .select('kills, member_id, event_id, member:members(id, display_name, rank:ranks(name), company:companies(id, name)), event:events(week_start)')

    if (!data) return

    const weekEntries = data.filter((e: any) => e.event?.week_start === weekStartStr)
    const map: Record<string, LeaderboardEntry> = {}

    for (const entry of weekEntries) {
      const m = entry.member as any
      if (!m) continue
      const id = m.id as string
      if (!map[id]) {
        map[id] = {
          member_id:       id,
          display_name:    m.display_name as string,
          rank_name:       m.rank?.name ?? null,
          company_name:    m.company?.name ?? null,
          company_id:      m.company?.id ?? null,
          total_kills:     0,
          events_attended: 0,
          kills_per_event: 0,
          position:        0,
        }
      }
      map[id].total_kills     += entry.kills as number
      map[id].events_attended += 1
    }

    const sorted = Object.values(map)
      .sort((a, b) => b.total_kills - a.total_kills)
      .slice(0, 10)
      .map((e, i) => ({
        ...e,
        kills_per_event: e.events_attended > 0 ? +(e.total_kills / e.events_attended).toFixed(1) : 0,
        position: i + 1,
      }))

    setEntries(sorted)
  }, [supabase, weekStartStr])

  useEffect(() => {
    const channel = supabase
      .channel('home-kill-entries')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kill_entries' }, () => {
        void rebuildLeaderboard()
      })
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [supabase, rebuildLeaderboard])

  const maxCompanyKills = Math.max(...companyStats.map(c => c.total_kills), 1)

  return (
    <>
      {/* Hero band */}
      <div
        style={{
          background: 'var(--color-mid)',
          borderBottom: '1px solid var(--color-dim)',
          padding: '32px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: '1fr auto 200px',
            gap: '24px',
            alignItems: 'center',
          }}
        >
          {/* Title */}
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
                fontSize: 'clamp(36px, 5vw, 64px)',
                color: 'var(--color-white)',
                letterSpacing: '0.05em',
                lineHeight: 1,
                margin: 0,
              }}
            >
              The Royal Rangers
            </h1>
            <p
              style={{
                fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                fontSize: '11px',
                color: 'var(--color-fade)',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                marginTop: '8px',
              }}
            >
              Holdfast: Nations at War — {establishedAt ? `Est. ${new Date(establishedAt).getFullYear()}` : 'Regiment'}
            </p>
          </div>

          {/* Separator */}
          <div style={{ width: '2px', height: '60px', background: 'var(--color-dim)' }} />

          {/* Stats grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {[
              { label: 'This Week', value: totalKills.toString() },
              { label: 'Companies', value: companyStats.length.toString() },
              { label: 'Est.', value: establishedAt ? new Date(establishedAt).getFullYear().toString() : '—' },
              { label: 'Top', value: entries[0]?.total_kills.toString() ?? '0' },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  padding: '10px 12px',
                  background: 'var(--color-black)',
                  border: '1px solid var(--color-dim)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                    fontSize: '9px',
                    color: 'var(--color-fader)',
                    letterSpacing: '0.15em',
                    textTransform: 'uppercase',
                    marginBottom: '4px',
                  }}
                >
                  {label}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
                    fontSize: '28px',
                    color: 'var(--color-white)',
                    lineHeight: 1,
                    letterSpacing: '0.03em',
                  }}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3-column grid */}
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 2px 1fr 2px 1fr',
          gap: 0,
          minHeight: '600px',
        }}
      >
        {/* Col 1: Leaderboard */}
        <div style={{ padding: '24px 20px 24px 0' }}>
          <h2 className="sec-head" style={{ marginBottom: '16px' }}>This Week</h2>
          <LeaderboardTable entries={entries} />
        </div>

        {/* Separator */}
        <div style={{ background: 'var(--color-dim)', margin: '24px 0' }} />

        {/* Col 2: Companies + Events */}
        <div style={{ padding: '24px 20px' }}>
          <h2 className="sec-head" style={{ marginBottom: '16px' }}>Company Standings</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '32px' }}>
            {companyStats.map((cs, i) => (
              <CompanyCard key={cs.company_id} stats={cs} rank={i + 1} maxKills={maxCompanyKills} />
            ))}
          </div>

          <h2 className="sec-head" style={{ marginBottom: '16px' }}>Recent Events</h2>
          <div>
            {recentEvents.slice(0, 5).map(event => (
              <EventList key={event.id} event={event} />
            ))}
          </div>
        </div>

        {/* Separator */}
        <div style={{ background: 'var(--color-dim)', margin: '24px 0' }} />

        {/* Col 3: Announcements */}
        <div style={{ padding: '24px 0 24px 20px' }}>
          <h2 className="sec-head" style={{ marginBottom: '16px' }}>Orders &amp; Dispatches</h2>
          <div>
            {announcements.map(a => (
              <AnnouncementCard key={a.id} announcement={a} />
            ))}
            {announcements.length === 0 && (
              <p
                style={{
                  fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                  fontSize: '11px',
                  color: 'var(--color-fader)',
                  padding: '16px 0',
                }}
              >
                No announcements.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

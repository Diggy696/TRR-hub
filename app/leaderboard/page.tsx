'use client'

import { useState, useEffect, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import type { LeaderboardEntry } from '@/lib/types/database'
import { getWeekStart } from '@/lib/utils/weekUtils'
import { composeName } from '@/lib/utils/nameUtils'
import Link from 'next/link'

type TimeRange = 'week' | 'last_week' | '4weeks' | 'all' | 'custom'

const RANGES: { value: TimeRange; label: string }[] = [
  { value: 'week',      label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: '4weeks',    label: 'Last 4 Weeks' },
  { value: 'all',       label: 'All Time' },
  { value: 'custom',    label: 'Custom' },
]

const PAGE_SIZE = 25

export default function LeaderboardPage() {
  const [range,           setRange]          = useState<TimeRange>('week')
  const [companyFilter,   setCompanyFilter]  = useState<string>('all')
  const [sortCol,         setSortCol]        = useState<keyof LeaderboardEntry>('total_kills')
  const [sortDir,         setSortDir]        = useState<'asc' | 'desc'>('desc')
  const [page,            setPage]           = useState(0)
  const [entries,         setEntries]        = useState<LeaderboardEntry[]>([])
  const [companies,       setCompanies]      = useState<Array<{ id: string; name: string }>>([])
  const [loading,         setLoading]        = useState(true)
  const [customStart,     setCustomStart]    = useState('')
  const [customEnd,       setCustomEnd]      = useState('')

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    supabase.from('companies').select('id, name').then(({ data }) => {
      setCompanies(data ?? [])
    })
  }, [supabase])

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true)
    const now       = new Date()
    const thisWeek  = getWeekStart(now)
    const lastWeek  = new Date(thisWeek); lastWeek.setDate(lastWeek.getDate() - 7)
    const four      = new Date(thisWeek); four.setDate(four.getDate() - 28)

    let startDate: string | null = null
    let endDate: string | null   = null

    if (range === 'week') {
      startDate = thisWeek.toISOString().split('T')[0]
    } else if (range === 'last_week') {
      startDate = lastWeek.toISOString().split('T')[0]
      endDate   = new Date(thisWeek.getTime() - 86400000).toISOString().split('T')[0]
    } else if (range === '4weeks') {
      startDate = four.toISOString().split('T')[0]
    } else if (range === 'custom') {
      startDate = customStart || null
      endDate   = customEnd || null
    }

    let q = supabase
      .from('kill_entries')
      .select('kills, member_id, event_id, member:members(id, display_name, rank:ranks(name), company:companies(id, name)), event:events(event_date, week_start)')

    if (startDate) q = q.gte('event.event_date', startDate)
    if (endDate)   q = q.lte('event.event_date', endDate)

    const { data } = await q

    const map: Record<string, LeaderboardEntry> = {}
    for (const entry of (data ?? [])) {
      const m = entry.member as any
      if (!m) continue
      if (companyFilter !== 'all' && m.company?.id !== companyFilter) continue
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
      .map(e => ({
        ...e,
        kills_per_event: e.events_attended > 0 ? +(e.total_kills / e.events_attended).toFixed(1) : 0,
      }))
      .sort((a, b) => {
        const av = a[sortCol] as number
        const bv = b[sortCol] as number
        return sortDir === 'desc' ? bv - av : av - bv
      })
      .map((e, i) => ({ ...e, position: i + 1 }))

    setEntries(sorted)
    setPage(0)
    setLoading(false)
  }, [supabase, range, companyFilter, sortCol, sortDir, customStart, customEnd])

  useEffect(() => { void fetchLeaderboard() }, [fetchLeaderboard])

  function toggleSort(col: keyof LeaderboardEntry) {
    if (sortCol === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortCol(col); setSortDir('desc') }
  }

  const paginated  = entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(entries.length / PAGE_SIZE)

  const headerCell = (label: string, col: keyof LeaderboardEntry) => (
    <th
      onClick={() => toggleSort(col)}
      style={{
        fontFamily: 'var(--font-mono, "DM Mono", monospace)',
        fontSize: '9px',
        letterSpacing: '0.15em',
        textTransform: 'uppercase',
        color: sortCol === col ? 'var(--color-white)' : 'var(--color-fader)',
        padding: '10px 12px',
        textAlign: 'right',
        cursor: 'pointer',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        background: 'var(--color-mid)',
        borderBottom: '1px solid var(--color-dim)',
      }}
    >
      {label} {sortCol === col ? (sortDir === 'desc' ? '↓' : '↑') : ''}
    </th>
  )

  const medalColor = (pos: number) =>
    pos === 1 ? '#b8860b' : pos === 2 ? '#888' : pos === 3 ? '#a0522d' : 'transparent'

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '1000px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '24px' }}>Leaderboard</h1>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {/* Time range */}
          <div style={{ display: 'flex', border: '1px solid var(--color-dim)' }}>
            {RANGES.map(r => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                style={{
                  fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '8px 14px',
                  background: range === r.value ? 'var(--color-red)' : 'var(--color-mid)',
                  color:  range === r.value ? 'var(--color-white)' : 'var(--color-fade)',
                  border: 'none',
                  cursor: 'pointer',
                  borderRight: '1px solid var(--color-dim)',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Company filter */}
          <select
            value={companyFilter}
            onChange={e => setCompanyFilter(e.target.value)}
            style={{
              fontFamily: 'var(--font-mono, "DM Mono", monospace)',
              fontSize: '10px',
              letterSpacing: '0.1em',
              padding: '8px 12px',
              background: 'var(--color-mid)',
              color: 'var(--color-fade)',
              border: '1px solid var(--color-dim)',
              cursor: 'pointer',
            }}
          >
            <option value="all">All Companies</option>
            {companies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Custom date range */}
        {range === 'custom' && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', alignItems: 'center' }}>
            <input
              type="date"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              style={{
                fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                fontSize: '11px',
                padding: '8px',
                background: 'var(--color-mid)',
                color: 'var(--color-white)',
                border: '1px solid var(--color-dim)',
              }}
            />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)' }}>to</span>
            <input
              type="date"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              style={{
                fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                fontSize: '11px',
                padding: '8px',
                background: 'var(--color-mid)',
                color: 'var(--color-white)',
                border: '1px solid var(--color-dim)',
              }}
            />
          </div>
        )}

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--color-fader)', padding: '10px 12px', textAlign: 'left', background: 'var(--color-mid)', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }}>#</th>
                <th style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--color-fader)', padding: '10px 12px', textAlign: 'left', background: 'var(--color-mid)', borderBottom: '1px solid var(--color-dim)' }}>Member</th>
                {headerCell('Company', 'company_name')}
                {headerCell('Events', 'events_attended')}
                {headerCell('K/E', 'kills_per_event')}
                {headerCell('Kills', 'total_kills')}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} style={{ padding: '12px', borderBottom: '1px solid var(--color-dim)' }}>
                        <div style={{ height: '12px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', width: j === 1 ? '140px' : '60px' }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>
                    No data for this period.
                  </td>
                </tr>
              ) : paginated.map(entry => (
                <tr
                  key={entry.member_id}
                  style={{ borderLeft: `3px solid ${medalColor(entry.position)}` }}
                >
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: medalColor(entry.position) !== 'transparent' ? medalColor(entry.position) : 'var(--color-fader)', borderBottom: '1px solid var(--color-dim)', fontWeight: entry.position <= 3 ? 'bold' : 'normal' }}>
                    {entry.position}
                  </td>
                  <td style={{ padding: '12px', borderBottom: '1px solid var(--color-dim)' }}>
                    <Link
                      href={`/members/${entry.member_id}`}
                      style={{ fontFamily: 'var(--font-body, "DM Sans", sans-serif)', fontSize: '13px', color: 'var(--color-white)', textDecoration: 'none' }}
                    >
                      {composeName(entry.rank_name ?? '', entry.display_name)}
                    </Link>
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', textAlign: 'right', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }}>
                    {entry.company_name ?? '—'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-white)', textAlign: 'right', borderBottom: '1px solid var(--color-dim)' }}>
                    {entry.events_attended}
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-fade)', textAlign: 'right', borderBottom: '1px solid var(--color-dim)' }}>
                    {entry.kills_per_event.toFixed(1)}
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '20px', color: 'var(--color-white)', textAlign: 'right', borderBottom: '1px solid var(--color-dim)', letterSpacing: '0.03em' }}>
                    {entry.total_kills}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '24px' }}>
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px 16px', background: 'var(--color-mid)', color: page === 0 ? 'var(--color-fader)' : 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: page === 0 ? 'default' : 'pointer' }}
            >
              ← Prev
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', display: 'flex', alignItems: 'center', padding: '0 12px' }}>
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px 16px', background: 'var(--color-mid)', color: page >= totalPages - 1 ? 'var(--color-fader)' : 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: page >= totalPages - 1 ? 'default' : 'pointer' }}
            >
              Next →
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}

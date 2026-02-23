'use client'

import { useState, useEffect, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { Event, KillEntryWithRelations } from '@/lib/types/database'
import { composeName } from '@/lib/utils/nameUtils'

const PAGE_SIZE = 20

interface EventsClientProps {
  initialEvents: Array<Event & { total_kills: number; attendee_count: number }>
  totalCount:    number
}

export default function EventsClient({ initialEvents, totalCount }: EventsClientProps) {
  const [events,        setEvents]        = useState(initialEvents)
  const [page,          setPage]          = useState(0)
  const [loading,       setLoading]       = useState(false)
  const [selected,      setSelected]      = useState<string | null>(null)
  const [detail,        setDetail]        = useState<KillEntryWithRelations[] | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const fetchPage = useCallback(async (p: number) => {
    setLoading(true)
    const from = p * PAGE_SIZE
    const to   = from + PAGE_SIZE - 1

    const { data } = await supabase
      .from('events')
      .select('*, kill_entries(kills)')
      .order('event_date', { ascending: false })
      .range(from, to)

    const withStats = (data ?? []).map((e: any) => ({
      ...e,
      total_kills:    (e.kill_entries ?? []).reduce((s: number, ke: any) => s + ke.kills, 0),
      attendee_count: (e.kill_entries ?? []).length,
    }))

    setEvents(withStats)
    setLoading(false)
  }, [supabase])

  async function openDetail(eventId: string) {
    setSelected(eventId)
    setDetailLoading(true)
    const { data } = await supabase
      .from('kill_entries')
      .select('*, member:members(id, display_name, rank:ranks(name), company:companies(id, name))')
      .eq('event_id', eventId)
      .order('kills', { ascending: false })
    setDetail((data ?? []) as KillEntryWithRelations[])
    setDetailLoading(false)
  }

  function closeDetail() {
    setSelected(null)
    setDetail(null)
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const regionColor = (r: string) => r === 'EU' ? '#1d4ed8' : '#15803d'

  const formatDate = (d: string) => {
    const dt = new Date(d)
    return {
      day: dt.getUTCDate().toString().padStart(2, '0'),
      month: dt.toLocaleString('en', { month: 'short', timeZone: 'UTC' }).toUpperCase(),
      year: dt.getUTCFullYear().toString(),
    }
  }

  return (
    <>
      {loading ? (
        Array.from({ length: 10 }).map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: '12px', padding: '12px 0', borderBottom: '1px solid var(--color-dim)', alignItems: 'flex-start' }}>
            <div style={{ width: '40px', height: '44px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ height: '14px', width: '200px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '6px' }} />
              <div style={{ height: '10px', width: '120px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', opacity: 0.6 }} />
            </div>
          </div>
        ))
      ) : (
        events.map(event => {
          const { day, month } = formatDate(event.event_date)
          return (
            <div
              key={event.id}
              onClick={() => void openDetail(event.id)}
              style={{
                display: 'flex',
                gap: '12px',
                padding: '12px 0',
                borderBottom: '1px solid var(--color-dim)',
                alignItems: 'flex-start',
                cursor: 'pointer',
              }}
            >
              {/* Date box */}
              <div
                style={{
                  width: '44px',
                  flexShrink: 0,
                  background: 'var(--color-dim)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 4px',
                }}
              >
                <span style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '24px', color: 'var(--color-white)', lineHeight: 1 }}>{day}</span>
                <span style={{ fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '9px', color: 'var(--color-fade)', letterSpacing: '0.1em' }}>{month}</span>
              </div>

              {/* Info */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '12px', color: 'var(--color-white)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {event.name}
                  </span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
                    padding: '2px 6px', background: regionColor(event.region),
                    color: 'var(--color-white)',
                  }}>{event.region}</span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.1em',
                    padding: '2px 6px', background: 'var(--color-dim)', color: 'var(--color-fade)',
                  }}>{event.event_type}</span>
                </div>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fader)' }}>
                    {event.attendee_count} attendees
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fade)' }}>
                    {event.total_kills} kills
                  </span>
                </div>
              </div>

              {/* Arrow */}
              <div style={{ color: 'var(--color-dim)', fontSize: '16px', lineHeight: 1, paddingTop: '8px' }}>›</div>
            </div>
          )
        })
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '24px' }}>
          <button
            onClick={() => { const p = Math.max(0, page - 1); setPage(p); void fetchPage(p) }}
            disabled={page === 0}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px 16px', background: 'var(--color-mid)', color: page === 0 ? 'var(--color-fader)' : 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: page === 0 ? 'default' : 'pointer' }}
          >
            ← Prev
          </button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', display: 'flex', alignItems: 'center', padding: '0 12px' }}>
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => { const p = Math.min(totalPages - 1, page + 1); setPage(p); void fetchPage(p) }}
            disabled={page >= totalPages - 1}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px 16px', background: 'var(--color-mid)', color: page >= totalPages - 1 ? 'var(--color-fader)' : 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: page >= totalPages - 1 ? 'default' : 'pointer' }}
          >
            Next →
          </button>
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
          <div style={{ width: '100%', maxWidth: '500px', maxHeight: '80vh', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', display: 'flex', flexDirection: 'column', margin: '16px' }}>
            {/* Modal header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--color-dim)' }}>
              <h2 style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', margin: 0, letterSpacing: '0.05em' }}>
                {events.find(e => e.id === selected)?.name ?? 'Event'}
              </h2>
              <button onClick={closeDetail} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-fade)', fontSize: '20px', lineHeight: 1 }}>✕</button>
            </div>

            {/* Kill list */}
            <div style={{ overflowY: 'auto', padding: '0 20px' }}>
              {detailLoading ? (
                <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>Loading…</div>
              ) : (detail ?? []).length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>No kill entries.</div>
              ) : (detail ?? []).map((ke, i) => {
                const m = ke.member as any
                return (
                  <div key={ke.id} style={{ display: 'grid', gridTemplateColumns: '24px 1fr auto', gap: '12px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-dim)' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>{i + 1}</span>
                    <div>
                      <div style={{ fontFamily: 'var(--font-body, "DM Sans", sans-serif)', fontSize: '13px', color: 'var(--color-white)' }}>
                        {m ? composeName(m.rank?.name ?? '', m.display_name as string) : '—'}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-fader)' }}>{m?.company?.name ?? ''}</div>
                    </div>
                    <span style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', letterSpacing: '0.03em' }}>{ke.kills}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

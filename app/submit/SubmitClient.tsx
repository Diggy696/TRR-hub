'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { toast } from '@/components/ui/use-toast'
import type { Event, MemberWithRelations, LeaderboardEntry } from '@/lib/types/database'
import { composeName } from '@/lib/utils/nameUtils'
import MemberCombobox from '@/components/MemberCombobox'
import LeaderboardTable from '@/components/LeaderboardTable'
import Link from 'next/link'

interface SubmitClientProps {
  events:        Event[]
  currentMember: MemberWithRelations | null
  isAdmin:       boolean
  allMembers:    MemberWithRelations[]
}

const RATE_LIMIT_SECONDS = 300 // 5 minutes

export default function SubmitClient({ events, currentMember, isAdmin, allMembers }: SubmitClientProps) {
  const router = useRouter()

  const [step,          setStep]          = useState(1)
  const [selectedEvent, setSelectedEvent] = useState<string>('')
  const [selectedMember,setSelectedMember]= useState<string>(currentMember?.id ?? '')
  const [kills,         setKills]         = useState(0)
  const [submitting,    setSubmitting]    = useState(false)
  const [existingEntry, setExistingEntry] = useState<{ id: string; kills: number } | null>(null)
  const [showConfirm,   setShowConfirm]   = useState(false)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [leaderboard,   setLeaderboard]   = useState<LeaderboardEntry[]>([])
  const [rateLimitRemaining, setRateLimitRemaining] = useState(0)
  const [showCreateEvent,  setShowCreateEvent]  = useState(false)
  const [newEventName,  setNewEventName]  = useState('')
  const [newEventDate,  setNewEventDate]  = useState('')
  const [newEventRegion, setNewEventRegion] = useState<'NA' | 'EU'>('NA')
  const [newEventType,  setNewEventType]  = useState<'Linebattle' | 'Groupfight' | 'Practice' | 'Other'>('Linebattle')

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  // Load existing entry when event+member changes
  useEffect(() => {
    if (!selectedEvent || !selectedMember) return
    supabase
      .from('kill_entries')
      .select('id, kills, updated_at')
      .eq('event_id', selectedEvent)
      .eq('member_id', selectedMember)
      .single()
      .then(({ data }) => {
        if (data) {
          setExistingEntry({ id: data.id, kills: data.kills })
          setKills(data.kills)
          // Check rate limit
          if (!isAdmin) {
            const updated = new Date(data.updated_at).getTime()
            const elapsed = (Date.now() - updated) / 1000
            const remaining = Math.max(0, RATE_LIMIT_SECONDS - elapsed)
            setRateLimitRemaining(Math.ceil(remaining))
          }
        } else {
          setExistingEntry(null)
          setKills(0)
          setRateLimitRemaining(0)
        }
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEvent, selectedMember])

  // Rate limit countdown
  useEffect(() => {
    if (rateLimitRemaining <= 0) return
    const interval = setInterval(() => {
      setRateLimitRemaining(r => Math.max(0, r - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [rateLimitRemaining])

  // Real-time leaderboard for selected event
  const buildLeaderboard = useCallback(async (eventId: string) => {
    const { data } = await supabase
      .from('kill_entries')
      .select('kills, member_id, member:members(id, display_name, rank:ranks(name), company:companies(id, name))')
      .eq('event_id', eventId)
      .order('kills', { ascending: false })

    if (!data) return
    setLeaderboard(
      data.map((e: any, i: number) => ({
        member_id:       (e.member as any)?.id ?? '',
        display_name:    (e.member as any)?.display_name ?? '',
        rank_name:       (e.member as any)?.rank?.name ?? null,
        company_name:    (e.member as any)?.company?.name ?? null,
        company_id:      (e.member as any)?.company?.id ?? null,
        total_kills:     e.kills as number,
        events_attended: 1,
        kills_per_event: e.kills as number,
        position:        i + 1,
      }))
    )
  }, [supabase])

  useEffect(() => {
    if (!selectedEvent) { setLeaderboard([]); return }
    void buildLeaderboard(selectedEvent)
    const channel = supabase
      .channel(`event-${selectedEvent}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kill_entries', filter: `event_id=eq.${selectedEvent}` }, () => {
        void buildLeaderboard(selectedEvent)
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [selectedEvent, supabase, buildLeaderboard])

  async function createEvent() {
    if (!newEventName || !newEventDate) return
    const { data, error } = await supabase
      .from('events')
      .insert({ name: newEventName, event_date: newEventDate, region: newEventRegion, event_type: newEventType })
      .select()
      .single()
    if (error || !data) { toast({ title: 'Error', description: error?.message ?? 'Failed', variant: 'destructive' }); return }
    setSelectedEvent((data as any).id as string)
    setShowCreateEvent(false)
    setNewEventName('')
    setNewEventDate('')
    toast({ title: 'Event created', description: (data as any).name as string })
    router.refresh()
  }

  async function handleSubmit() {
    if (!selectedEvent || !selectedMember) return
    if (kills > 50 && kills < 100 && !showConfirm) { setShowConfirm(true); return }
    if (kills >= 100) return

    setSubmitting(true)
    let error: any = null

    if (existingEntry) {
      const { error: e } = await supabase
        .from('kill_entries')
        .update({ kills, submitted_by_member_id: currentMember?.id ?? null })
        .eq('id', existingEntry.id)
      error = e
    } else {
      const { error: e } = await supabase
        .from('kill_entries')
        .insert({ event_id: selectedEvent, member_id: selectedMember, kills, submitted_by_member_id: currentMember?.id ?? null })
      error = e
    }

    setSubmitting(false)
    setShowConfirm(false)

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      const eventName = events.find(e => e.id === selectedEvent)?.name ?? 'event'
      toast({
        title: existingEntry ? 'Entry updated' : 'Kills submitted',
        description: `${kills} kills for ${eventName}`,
      })
      setExistingEntry({ id: existingEntry?.id ?? '', kills })
      if (!isAdmin) setRateLimitRemaining(RATE_LIMIT_SECONDS)
    }
  }

  const selectedEventObj = events.find(e => e.id === selectedEvent)
  const canSubmit = selectedEvent && selectedMember && kills < 100 && rateLimitRemaining === 0

  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-mono, "DM Mono", monospace)',
    fontSize: '9px',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    color: 'var(--color-fader)',
    display: 'block',
    marginBottom: '8px',
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '32px', alignItems: 'start' }}>
      {/* Form */}
      <div>
        {/* Edit mode banner */}
        {existingEntry && (
          <div style={{ background: 'rgba(185,28,28,0.15)', border: '1px solid var(--color-red)', padding: '10px 16px', marginBottom: '20px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-red)', letterSpacing: '0.1em' }}>
            ◆ Editing existing entry — currently {existingEntry.kills} kills
          </div>
        )}

        {/* Rate limit warning */}
        {rateLimitRemaining > 0 && !isAdmin && (
          <div style={{ background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '10px 16px', marginBottom: '20px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', letterSpacing: '0.1em' }}>
            Rate limited — can update again in {Math.floor(rateLimitRemaining / 60)}:{(rateLimitRemaining % 60).toString().padStart(2, '0')}
          </div>
        )}

        {/* Step 1: Event */}
        <div style={{ marginBottom: '24px' }}>
          <label style={labelStyle}>Step 1 — Select Event</label>
          <select
            value={selectedEvent}
            onChange={e => { setSelectedEvent(e.target.value); setStep(Math.max(step, 2)) }}
            style={{
              width: '100%',
              fontFamily: 'var(--font-mono)', fontSize: '12px',
              padding: '10px 12px',
              background: 'var(--color-mid)', color: 'var(--color-white)',
              border: '1px solid var(--color-dim)', outline: 'none',
            }}
          >
            <option value="">Select an event…</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>
                {new Date(e.event_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })} — {e.name} [{e.region}]
              </option>
            ))}
          </select>
          <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setShowRequestModal(true)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-fade)', background: 'none', border: '1px solid var(--color-dim)', padding: '6px 12px', cursor: 'pointer' }}
            >
              Don&apos;t see your event?
            </button>
            {isAdmin && (
              <button
                onClick={() => setShowCreateEvent(v => !v)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-white)', background: 'var(--color-red)', border: 'none', padding: '6px 12px', cursor: 'pointer' }}
              >
                + Quick Create
              </button>
            )}
          </div>
          {showCreateEvent && isAdmin && (
            <div style={{ marginTop: '12px', padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input placeholder="Event name" value={newEventName} onChange={e => setNewEventName(e.target.value)} style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '8px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', outline: 'none' }} />
              <input type="date" value={newEventDate} onChange={e => setNewEventDate(e.target.value)} style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '8px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', outline: 'none' }} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <select value={newEventRegion} onChange={e => setNewEventRegion(e.target.value as 'NA' | 'EU')} style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)' }}>
                  <option value="NA">NA</option>
                  <option value="EU">EU</option>
                </select>
                <select value={newEventType} onChange={e => setNewEventType(e.target.value as any)} style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '8px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)' }}>
                  <option value="Linebattle">Linebattle</option>
                  <option value="Groupfight">Groupfight</option>
                  <option value="Practice">Practice</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <button onClick={() => void createEvent()} style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-white)', background: 'var(--color-red)', border: 'none', padding: '10px', cursor: 'pointer' }}>
                Create Event
              </button>
            </div>
          )}
        </div>

        {/* Step 2: Member */}
        {step >= 2 && (
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Step 2 — Member</label>
            {isAdmin ? (
              <MemberCombobox
                members={allMembers}
                value={selectedMember}
                onChange={id => { setSelectedMember(id); setStep(Math.max(step, 3)) }}
                placeholder="Select member…"
              />
            ) : (
              <div style={{ padding: '10px 12px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-white)' }}>
                {currentMember ? composeName(currentMember.rank?.name ?? '', currentMember.display_name) : '—'}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Kills */}
        {step >= 3 || selectedMember ? (
          <div style={{ marginBottom: '32px' }}>
            <label style={labelStyle}>Step 3 — Kill Count</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={() => setKills(k => Math.max(0, k - 1))}
                style={{ width: '44px', height: '44px', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '24px', background: 'var(--color-mid)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: 'pointer' }}
              >
                −
              </button>
              <input
                type="number"
                min={0}
                max={99}
                value={kills}
                onChange={e => setKills(Math.min(99, Math.max(0, parseInt(e.target.value) || 0)))}
                style={{ width: '80px', textAlign: 'center', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '32px', padding: '6px', background: 'var(--color-mid)', color: kills >= 100 ? 'var(--color-red)' : 'var(--color-white)', border: '1px solid var(--color-dim)', outline: 'none' }}
              />
              <button
                onClick={() => setKills(k => Math.min(99, k + 1))}
                style={{ width: '44px', height: '44px', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '24px', background: 'var(--color-mid)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', cursor: 'pointer' }}
              >
                +
              </button>
            </div>
            {kills >= 100 && (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-red)', marginTop: '8px' }}>
                Maximum 99 kills. Contact an admin for higher values.
              </p>
            )}
          </div>
        ) : null}

        {/* Submit */}
        <button
          onClick={() => void handleSubmit()}
          disabled={!canSubmit || submitting}
          style={{
            fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
            fontSize: '18px',
            letterSpacing: '0.08em',
            padding: '14px 32px',
            background: canSubmit && !submitting ? 'var(--color-red)' : 'var(--color-dim)',
            color: 'var(--color-white)',
            border: 'none',
            cursor: canSubmit && !submitting ? 'pointer' : 'not-allowed',
            width: '100%',
          }}
        >
          {submitting ? 'Submitting…' : existingEntry ? 'Update Entry' : 'Submit Kills'}
        </button>
      </div>

      {/* Live leaderboard */}
      <div>
        <h3 style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '18px', color: 'var(--color-white)', letterSpacing: '0.05em', marginBottom: '16px' }}>
          {selectedEventObj ? selectedEventObj.name : 'Live Leaderboard'}
        </h3>
        {leaderboard.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>
            {selectedEvent ? 'No entries yet.' : 'Select an event to see live standings.'}
          </p>
        ) : (
          <LeaderboardTable entries={leaderboard} highlightMemberId={selectedMember} />
        )}
      </div>

      {/* Confirmation dialog */}
      {showConfirm && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
          <div style={{ width: '100%', maxWidth: '380px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '24px', margin: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', marginBottom: '12px', letterSpacing: '0.05em' }}>Confirm High Kill Count</h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-fade)', marginBottom: '20px' }}>
              You&apos;re submitting <strong style={{ color: 'var(--color-white)' }}>{kills} kills</strong>. Please confirm this is correct.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setShowConfirm(false)} style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '10px', background: 'none', color: 'var(--color-fade)', border: '1px solid var(--color-dim)', cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => void handleSubmit()} style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '10px', background: 'var(--color-red)', color: 'var(--color-white)', border: 'none', cursor: 'pointer' }}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* Event request modal */}
      {showRequestModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
          <EventRequestInline memberId={currentMember?.id ?? null} onClose={() => setShowRequestModal(false)} />
        </div>
      )}
    </div>
  )
}

function EventRequestInline({ memberId, onClose }: { memberId: string | null; onClose: () => void }) {
  const [desc,       setDesc]       = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success,    setSuccess]    = useState(false)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  async function submit() {
    if (desc.length < 10) return
    setSubmitting(true)
    await supabase.from('event_requests').insert({ description: desc, requested_by_member_id: memberId })
    setSubmitting(false)
    setSuccess(true)
    setTimeout(onClose, 2000)
  }

  return (
    <div style={{ width: '100%', maxWidth: '400px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '24px', margin: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', margin: 0, letterSpacing: '0.05em' }}>Request an Event</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-fade)', fontSize: '18px' }}>✕</button>
      </div>
      {success ? (
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-fade)' }}>Request sent! An admin will add it shortly.</p>
      ) : (
        <>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-fade)', marginBottom: '16px' }}>
            Don&apos;t see your event? Describe it and an admin will add it.
          </p>
          <textarea
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="Describe the event (name, date, region)…"
            rows={3}
            style={{ width: '100%', fontFamily: 'var(--font-body)', fontSize: '13px', padding: '8px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
          />
          <button
            onClick={() => void submit()}
            disabled={desc.length < 10 || submitting}
            style={{ marginTop: '12px', width: '100%', fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '10px', background: desc.length >= 10 && !submitting ? 'var(--color-red)' : 'var(--color-dim)', color: 'var(--color-white)', border: 'none', cursor: desc.length >= 10 && !submitting ? 'pointer' : 'not-allowed' }}
          >
            {submitting ? 'Sending…' : 'Send Request'}
          </button>
        </>
      )}
    </div>
  )
}

'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { toast } from '@/components/ui/use-toast'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import MemberCombobox from '@/components/MemberCombobox'
import { composeName } from '@/lib/utils/nameUtils'
import { getWeekStart, getWeekEnd, formatWeekRange } from '@/lib/utils/weekUtils'
import type {
  MemberWithRelations, Rank, Company, Event, KillEntryWithRelations,
  PromotionWithRelations, Announcement, AuditLogWithRelations,
  RecurringEventTemplate, EventRequestWithRelations,
} from '@/lib/types/database'

// ── Tab list ──────────────────────────────────────────────────
const TABS = ['Members', 'Events', 'Kill Entries', 'Promotions', 'Announcements', 'Weekly Report', 'Exports', 'Audit Log'] as const
type Tab = typeof TABS[number]

// ── Small helpers ─────────────────────────────────────────────
const monoSm: React.CSSProperties = { fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '11px', color: 'var(--color-fade)' }
const headCell: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-fader)', padding: '10px 12px', textAlign: 'left', background: 'var(--color-mid)', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }
const bodyCell: React.CSSProperties = { padding: '10px 12px', borderBottom: '1px solid var(--color-dim)', fontFamily: 'var(--font-body, "DM Sans", sans-serif)', fontSize: '13px', color: 'var(--color-white)' }
const btnRed: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '6px 12px', background: 'var(--color-red)', color: 'var(--color-white)', border: 'none', cursor: 'pointer' }
const btnOutline: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '6px 12px', background: 'none', color: 'var(--color-fade)', border: '1px solid var(--color-dim)', cursor: 'pointer' }
const inputStyle: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '13px', padding: '8px 10px', background: 'var(--color-black)', color: 'var(--color-white)', border: '1px solid var(--color-dim)', outline: 'none', width: '100%', boxSizing: 'border-box' }
const selectStyle: React.CSSProperties = { ...inputStyle, cursor: 'pointer' }

function fieldLabel(label: string) {
  return <label style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-fader)', display: 'block', marginBottom: '5px' }}>{label}</label>
}

// ══════════════════════════════════════════════════════════════
export default function AdminPage() {
  const router   = useRouter()
  const [tab, setTab] = useState<Tab>('Members')
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/login'); return }
      const { data: m } = await supabase.from('members').select('is_admin').eq('auth_user_id', session.user.id).single()
      if (!m?.is_admin) {
        toast({ title: 'Access denied', description: 'Admin only.', variant: 'destructive' })
        router.push('/')
      } else {
        setIsAdmin(true)
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (isAdmin === null) return (
    <div style={{ minHeight: '100vh', background: 'var(--color-black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={monoSm}>Verifying access…</span>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '20px' }}>Admin Panel</h1>

        {/* Tab bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--color-dim)', marginBottom: '28px', overflowX: 'auto', gap: 0 }}>
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase',
                padding: '12px 18px', background: 'none', border: 'none',
                borderBottom: tab === t ? '2px solid var(--color-red)' : '2px solid transparent',
                color: tab === t ? 'var(--color-white)' : 'var(--color-fader)',
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'Members'        && <MembersTab      supabase={supabase} />}
        {tab === 'Events'         && <EventsTab       supabase={supabase} />}
        {tab === 'Kill Entries'   && <KillEntriesTab  supabase={supabase} />}
        {tab === 'Promotions'     && <PromotionsTab   supabase={supabase} />}
        {tab === 'Announcements'  && <AnnouncementsTab supabase={supabase} />}
        {tab === 'Weekly Report'  && <WeeklyReportTab supabase={supabase} />}
        {tab === 'Exports'        && <ExportsTab      supabase={supabase} />}
        {tab === 'Audit Log'      && <AuditLogTab     supabase={supabase} />}
      </main>
      <Footer />
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Members
// ══════════════════════════════════════════════════════════════
function MembersTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [members,    setMembers]    = useState<MemberWithRelations[]>([])
  const [ranks,      setRanks]      = useState<Rank[]>([])
  const [companies,  setCompanies]  = useState<Company[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [loading,    setLoading]    = useState(true)
  const [showAdd,    setShowAdd]    = useState(false)
  const [editing,    setEditing]    = useState<MemberWithRelations | null>(null)

  // Add form state
  const [addName,      setAddName]      = useState('')
  const [addRank,      setAddRank]      = useState('')
  const [addCompany,   setAddCompany]   = useState('')
  const [addJoinDate,  setAddJoinDate]  = useState('')
  const [addSaving,    setAddSaving]    = useState(false)

  // Edit form state
  const [editName,     setEditName]     = useState('')
  const [editRank,     setEditRank]     = useState('')
  const [editCompany,  setEditCompany]  = useState('')
  const [editJoinDate, setEditJoinDate] = useState('')
  const [editActive,   setEditActive]   = useState(true)
  const [editAdmin,    setEditAdmin]    = useState(false)
  const [editSaving,   setEditSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: m }, { data: r }, { data: c }] = await Promise.all([
      supabase.from('members').select('*, rank:ranks(*), company:companies(*)').order('display_name'),
      supabase.from('ranks').select('*').order('order_index'),
      supabase.from('companies').select('*').order('name'),
    ])
    setMembers((m ?? []) as MemberWithRelations[])
    setRanks((r ?? []) as Rank[])
    setCompanies((c ?? []) as Company[])
    setLoading(false)
  }, [supabase])

  useEffect(() => { void load() }, [load])

  async function addMember() {
    if (!addName.trim()) return
    setAddSaving(true)
    const { error } = await supabase.from('members').insert({ display_name: addName.trim(), rank_id: addRank || null, company_id: addCompany || null, join_date: addJoinDate || null })
    setAddSaving(false)
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return }
    toast({ title: 'Member added' })
    setShowAdd(false); setAddName(''); setAddRank(''); setAddCompany(''); setAddJoinDate('')
    void load()
  }

  function openEdit(m: MemberWithRelations) {
    setEditing(m)
    setEditName(m.display_name)
    setEditRank(m.rank_id ?? '')
    setEditCompany(m.company_id ?? '')
    setEditJoinDate(m.join_date ?? '')
    setEditActive(m.is_active)
    setEditAdmin(m.is_admin)
  }

  async function saveEdit() {
    if (!editing) return
    setEditSaving(true)
    const wasActive = editing.is_active
    const { error } = await supabase
      .from('members')
      .update({ display_name: editName, rank_id: editRank || null, company_id: editCompany || null, join_date: editJoinDate || null, is_active: editActive, is_admin: editAdmin })
      .eq('id', editing.id)
    setEditSaving(false)
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return }
    // Deactivate via API if needed
    if (wasActive && !editActive) {
      await fetch('/api/admin/deactivate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: editing.id }) })
    }
    toast({ title: 'Member updated' })
    setEditing(null)
    void load()
  }

  async function sendInvite(member: MemberWithRelations) {
    const email = prompt('Enter email address for invite:')
    if (!email) return
    const res = await fetch('/api/admin/invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: member.id, email }) })
    if (res.ok) toast({ title: 'Invite sent', description: email })
    else toast({ title: 'Error', description: 'Failed to send invite', variant: 'destructive' })
    void load()
  }

  async function unlinkAccount(member: MemberWithRelations) {
    if (!confirm(`Unlink ${member.display_name}'s account?`)) return
    const res = await fetch('/api/admin/unlink', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: member.id }) })
    if (res.ok) toast({ title: 'Account unlinked' })
    else toast({ title: 'Error', variant: 'destructive' })
    void load()
  }

  const displayed = members.filter(m => showInactive || m.is_active)

  return (
    <div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', alignItems: 'center' }}>
        <button onClick={() => setShowAdd(v => !v)} style={btnRed}>+ Add Member</button>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', ...monoSm, cursor: 'pointer' }}>
          <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} />
          Show Inactive
        </label>
      </div>

      {/* Add form */}
      {showAdd && (
        <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
          <div>{fieldLabel('Display Name')}<input style={inputStyle} value={addName} onChange={e => setAddName(e.target.value)} /></div>
          <div>{fieldLabel('Rank')}<select style={selectStyle} value={addRank} onChange={e => setAddRank(e.target.value)}><option value="">None</option>{ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div>{fieldLabel('Company')}<select style={selectStyle} value={addCompany} onChange={e => setAddCompany(e.target.value)}><option value="">None</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div>{fieldLabel('Join Date')}<input type="date" style={inputStyle} value={addJoinDate} onChange={e => setAddJoinDate(e.target.value)} /></div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}><button onClick={() => void addMember()} disabled={addSaving} style={{ ...btnRed, width: '100%', padding: '9px' }}>{addSaving ? '…' : 'Add'}</button></div>
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
          <div style={{ width: '100%', maxWidth: '520px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '24px', margin: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', margin: 0 }}>Edit Member</h3>
              <button onClick={() => setEditing(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-fade)', fontSize: '18px' }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>{fieldLabel('Display Name')}<input style={inputStyle} value={editName} onChange={e => setEditName(e.target.value)} /></div>
              <div>{fieldLabel('Rank')}<select style={selectStyle} value={editRank} onChange={e => setEditRank(e.target.value)}><option value="">None</option>{ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
              <div>{fieldLabel('Company')}<select style={selectStyle} value={editCompany} onChange={e => setEditCompany(e.target.value)}><option value="">None</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div>{fieldLabel('Join Date')}<input type="date" style={inputStyle} value={editJoinDate} onChange={e => setEditJoinDate(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
              <label style={{ display: 'flex', gap: '8px', alignItems: 'center', ...monoSm, cursor: 'pointer' }}><input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} /> Active</label>
              <label style={{ display: 'flex', gap: '8px', alignItems: 'center', ...monoSm, cursor: 'pointer' }}><input type="checkbox" checked={editAdmin} onChange={e => setEditAdmin(e.target.checked)} /> Admin</label>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              {editing.auth_user_id && <button onClick={() => void unlinkAccount(editing)} style={btnOutline}>Unlink Account</button>}
              {!editing.auth_user_id && <button onClick={() => void sendInvite(editing)} style={btnOutline}>{editing.invite_sent_at ? 'Resend Invite' : 'Send Invite'}</button>}
              <button onClick={() => void saveEdit()} disabled={editSaving} style={btnRed}>{editSaving ? '…' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? <div style={monoSm}>Loading…</div> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Name', 'Company', 'Rank', 'Join Date', 'Status', 'Account', 'Actions'].map(col => (
                  <th key={col} style={headCell}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayed.map(m => (
                <tr key={m.id}>
                  <td style={bodyCell}>{composeName(m.rank?.name ?? '', m.display_name)}{m.is_admin && <span style={{ marginLeft: '6px', fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: 'var(--color-red)', color: 'var(--color-white)' }}>ADMIN</span>}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{m.company?.name ?? '—'}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{m.rank?.name ?? '—'}</td>
                  <td style={{ ...bodyCell, ...monoSm, whiteSpace: 'nowrap' }}>{m.join_date ? new Date(m.join_date).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                  <td style={bodyCell}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: m.is_active ? 'rgba(34,197,94,0.15)' : 'var(--color-dim)', color: m.is_active ? '#4ade80' : 'var(--color-fader)' }}>
                      {m.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td style={bodyCell}>
                    {m.auth_user_id ? (
                      <span title={m.discord_username ?? undefined} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', cursor: 'default' }}>
                        LINKED {m.discord_username ? '◆' : ''}
                      </span>
                    ) : m.invite_sent_at ? (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: 'rgba(250,204,21,0.15)', color: '#fde68a' }}>INVITE SENT</span>
                    ) : (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: 'var(--color-dim)', color: 'var(--color-fader)' }}>UNLINKED</span>
                    )}
                  </td>
                  <td style={{ ...bodyCell, whiteSpace: 'nowrap' }}>
                    <button onClick={() => openEdit(m)} style={{ ...btnOutline, padding: '4px 10px', marginRight: '4px' }}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Events
// ══════════════════════════════════════════════════════════════
function EventsTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [events,    setEvents]    = useState<Event[]>([])
  const [templates, setTemplates] = useState<RecurringEventTemplate[]>([])
  const [requests,  setRequests]  = useState<EventRequestWithRelations[]>([])
  const [loading,   setLoading]   = useState(true)

  // Create event form
  const [showCreate, setShowCreate] = useState(false)
  const [evName,     setEvName]     = useState('')
  const [evDate,     setEvDate]     = useState('')
  const [evRegion,   setEvRegion]   = useState<'NA' | 'EU'>('NA')
  const [evType,     setEvType]     = useState<'Linebattle' | 'Groupfight' | 'Practice' | 'Other'>('Linebattle')
  const [evNotes,    setEvNotes]    = useState('')
  const [evSaving,   setEvSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: ev }, { data: t }, { data: r }] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: false }).limit(50),
      supabase.from('recurring_event_templates').select('*').order('day_of_week'),
      supabase.from('event_requests').select('*, requested_by:members(id, display_name), resolved_event:events(id, name)').eq('is_resolved', false).order('created_at', { ascending: false }),
    ])
    setEvents((ev ?? []) as Event[])
    setTemplates((t ?? []) as RecurringEventTemplate[])
    setRequests((r ?? []) as EventRequestWithRelations[])
    setLoading(false)
  }, [supabase])

  useEffect(() => { void load() }, [load])

  async function createEvent() {
    if (!evName || !evDate) return
    setEvSaving(true)
    const { error } = await supabase.from('events').insert({ name: evName, event_date: evDate, region: evRegion, event_type: evType, notes: evNotes || null })
    setEvSaving(false)
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return }
    toast({ title: 'Event created' })
    setShowCreate(false); setEvName(''); setEvDate(''); setEvNotes('')
    void load()
  }

  async function resolveRequest(req: EventRequestWithRelations) {
    const { error } = await supabase.from('event_requests').update({ is_resolved: true }).eq('id', req.id)
    if (error) { toast({ title: 'Error', variant: 'destructive' }); return }
    toast({ title: 'Request dismissed' })
    void load()
  }

  async function toggleTemplate(id: string, current: boolean) {
    await supabase.from('recurring_event_templates').update({ is_active: !current }).eq('id', id)
    void load()
  }

  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div>
      {/* Templates */}
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>Recurring Templates</h2>
      <div style={{ overflowX: 'auto', marginBottom: '32px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Name', 'Day', 'Region', 'Type', 'Active', ''].map(c => <th key={c} style={headCell}>{c}</th>)}</tr></thead>
          <tbody>
            {templates.map(t => (
              <tr key={t.id}>
                <td style={bodyCell}>{t.name}</td>
                <td style={{ ...bodyCell, ...monoSm }}>{DAYS[t.day_of_week]}</td>
                <td style={{ ...bodyCell, ...monoSm }}>{t.region}</td>
                <td style={{ ...bodyCell, ...monoSm }}>{t.event_type}</td>
                <td style={bodyCell}><span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: t.is_active ? 'rgba(34,197,94,0.15)' : 'var(--color-dim)', color: t.is_active ? '#4ade80' : 'var(--color-fader)' }}>{t.is_active ? 'ON' : 'OFF'}</span></td>
                <td style={bodyCell}><button onClick={() => void toggleTemplate(t.id, t.is_active)} style={{ ...btnOutline, padding: '4px 10px' }}>{t.is_active ? 'Disable' : 'Enable'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Manual events */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
        <h2 className="sec-head" style={{ margin: 0 }}>Manual Events</h2>
        <button onClick={() => setShowCreate(v => !v)} style={btnRed}>+ Create</button>
      </div>
      {showCreate && (
        <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
          <div style={{ gridColumn: 'span 2' }}>{fieldLabel('Event Name')}<input style={inputStyle} value={evName} onChange={e => setEvName(e.target.value)} /></div>
          <div>{fieldLabel('Date')}<input type="date" style={inputStyle} value={evDate} onChange={e => setEvDate(e.target.value)} /></div>
          <div>{fieldLabel('Region')}<select style={selectStyle} value={evRegion} onChange={e => setEvRegion(e.target.value as 'NA' | 'EU')}><option value="NA">NA</option><option value="EU">EU</option></select></div>
          <div>{fieldLabel('Type')}<select style={selectStyle} value={evType} onChange={e => setEvType(e.target.value as any)}><option value="Linebattle">Linebattle</option><option value="Groupfight">Groupfight</option><option value="Practice">Practice</option><option value="Other">Other</option></select></div>
          <div style={{ gridColumn: 'span 2' }}>{fieldLabel('Notes')}<input style={inputStyle} value={evNotes} onChange={e => setEvNotes(e.target.value)} /></div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}><button onClick={() => void createEvent()} disabled={evSaving} style={{ ...btnRed, width: '100%', padding: '9px' }}>{evSaving ? '…' : 'Create'}</button></div>
        </div>
      )}
      <div style={{ overflowX: 'auto', marginBottom: '32px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Date', 'Name', 'Region', 'Type', 'Recurring'].map(c => <th key={c} style={headCell}>{c}</th>)}</tr></thead>
          <tbody>
            {events.map(e => (
              <tr key={e.id}>
                <td style={{ ...bodyCell, ...monoSm, whiteSpace: 'nowrap' }}>{new Date(e.event_date).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td style={bodyCell}>{e.name}</td>
                <td style={{ ...bodyCell, ...monoSm }}>{e.region}</td>
                <td style={{ ...bodyCell, ...monoSm }}>{e.event_type}</td>
                <td style={bodyCell}><span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: e.is_recurring_generated ? 'var(--color-fade)' : 'var(--color-fader)' }}>{e.is_recurring_generated ? 'Auto' : 'Manual'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Event requests */}
      {requests.length > 0 && (
        <>
          <h2 className="sec-head" style={{ marginBottom: '14px' }}>Event Requests ({requests.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {requests.map(r => (
              <div key={r.id} style={{ padding: '12px 16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-white)', marginBottom: '4px' }}>{r.description}</div>
                  <div style={{ ...monoSm, fontSize: '10px' }}>Requested by {(r.requested_by as any)?.display_name ?? 'Unknown'} · {new Date(r.created_at).toLocaleDateString()}</div>
                </div>
                <button onClick={() => void resolveRequest(r)} style={{ ...btnOutline, whiteSpace: 'nowrap' }}>Dismiss</button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Kill Entries
// ══════════════════════════════════════════════════════════════
function KillEntriesTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [events,   setEvents]   = useState<Event[]>([])
  const [members,  setMembers]  = useState<MemberWithRelations[]>([])
  const [entries,  setEntries]  = useState<KillEntryWithRelations[]>([])
  const [selEvent, setSelEvent] = useState('')
  const [loading,  setLoading]  = useState(false)

  // Add form
  const [addMember, setAddMember] = useState('')
  const [addKills,  setAddKills]  = useState(0)
  const [addSaving, setAddSaving] = useState(false)

  // Edit
  const [editingId,    setEditingId]    = useState<string | null>(null)
  const [editKills,    setEditKills]    = useState(0)
  const [editSaving,   setEditSaving]   = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: false }),
      supabase.from('members').select('*, rank:ranks(*), company:companies(*)').eq('is_active', true).order('display_name'),
    ]).then(([{ data: ev }, { data: m }]) => {
      setEvents((ev ?? []) as Event[])
      setMembers((m ?? []) as MemberWithRelations[])
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selEvent) { setEntries([]); return }
    setLoading(true)
    supabase
      .from('kill_entries')
      .select('*, member:members(id, display_name, rank:ranks(name), company:companies(name)), submitted_by:members!kill_entries_submitted_by_member_id_fkey(display_name)')
      .eq('event_id', selEvent)
      .order('kills', { ascending: false })
      .then(({ data }) => { setEntries((data ?? []) as KillEntryWithRelations[]); setLoading(false) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selEvent])

  async function addEntry() {
    if (!selEvent || !addMember) return
    setAddSaving(true)
    const { error } = await supabase.from('kill_entries').upsert({ event_id: selEvent, member_id: addMember, kills: addKills }, { onConflict: 'member_id,event_id' })
    setAddSaving(false)
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return }
    toast({ title: 'Entry added' })
    setAddMember(''); setAddKills(0)
    const { data } = await supabase.from('kill_entries').select('*, member:members(id, display_name, rank:ranks(name), company:companies(name)), submitted_by:members!kill_entries_submitted_by_member_id_fkey(display_name)').eq('event_id', selEvent).order('kills', { ascending: false })
    setEntries((data ?? []) as KillEntryWithRelations[])
  }

  async function saveEdit(id: string) {
    setEditSaving(true)
    const { error } = await supabase.from('kill_entries').update({ kills: editKills }).eq('id', id)
    setEditSaving(false)
    if (error) { toast({ title: 'Error', variant: 'destructive' }); return }
    toast({ title: 'Entry updated' })
    setEditingId(null)
    setEntries(prev => prev.map(e => e.id === id ? { ...e, kills: editKills } : e))
  }

  async function zeroOut(id: string) {
    if (!confirm('Zero out this entry?')) return
    await supabase.from('kill_entries').update({ kills: 0 }).eq('id', id)
    setEntries(prev => prev.map(e => e.id === id ? { ...e, kills: 0 } : e))
    toast({ title: 'Entry zeroed' })
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '240px' }}>
          {fieldLabel('Select Event')}
          <select style={selectStyle} value={selEvent} onChange={e => setSelEvent(e.target.value)}>
            <option value="">Select event…</option>
            {events.map(e => <option key={e.id} value={e.id}>{new Date(e.event_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })} — {e.name}</option>)}
          </select>
        </div>
      </div>

      {selEvent && (
        <div style={{ padding: '12px 16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '20px', display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            {fieldLabel('Member')}
            <MemberCombobox members={members} value={addMember} onChange={setAddMember} placeholder="Select member…" />
          </div>
          <div style={{ width: '100px' }}>
            {fieldLabel('Kills')}
            <input type="number" min={0} max={99} style={inputStyle} value={addKills} onChange={e => setAddKills(parseInt(e.target.value) || 0)} />
          </div>
          <button onClick={() => void addEntry()} disabled={addSaving || !addMember} style={btnRed}>{addSaving ? '…' : 'Add Entry'}</button>
        </div>
      )}

      {loading ? <div style={monoSm}>Loading…</div> : entries.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Member', 'Company', 'Kills', 'Submitted By', 'Updated', 'Actions'].map(c => <th key={c} style={headCell}>{c}</th>)}</tr></thead>
            <tbody>
              {entries.map(e => {
                const m = e.member as any
                return (
                  <tr key={e.id}>
                    <td style={bodyCell}>{m ? composeName((m.rank as any)?.name ?? '', m.display_name as string) : '—'}</td>
                    <td style={{ ...bodyCell, ...monoSm }}>{(m?.company as any)?.name ?? '—'}</td>
                    <td style={bodyCell}>
                      {editingId === e.id ? (
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <input type="number" min={0} max={99} style={{ ...inputStyle, width: '70px' }} value={editKills} onChange={ev => setEditKills(parseInt(ev.target.value) || 0)} />
                          <button onClick={() => void saveEdit(e.id)} disabled={editSaving} style={{ ...btnRed, padding: '4px 8px' }}>✓</button>
                          <button onClick={() => setEditingId(null)} style={{ ...btnOutline, padding: '4px 8px' }}>✕</button>
                        </div>
                      ) : (
                        <span style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '20px', color: 'var(--color-white)' }}>{e.kills}</span>
                      )}
                    </td>
                    <td style={{ ...bodyCell, ...monoSm }}>{(e.submitted_by as any)?.display_name ?? '—'}</td>
                    <td style={{ ...bodyCell, ...monoSm, whiteSpace: 'nowrap' }}>{new Date(e.updated_at).toLocaleString()}</td>
                    <td style={{ ...bodyCell, whiteSpace: 'nowrap' }}>
                      <button onClick={() => { setEditingId(e.id); setEditKills(e.kills) }} style={{ ...btnOutline, padding: '4px 8px', marginRight: '4px' }}>Edit</button>
                      <button onClick={() => void zeroOut(e.id)} style={{ ...btnOutline, padding: '4px 8px' }}>Zero</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Promotions
// ══════════════════════════════════════════════════════════════
function PromotionsTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [members,    setMembers]    = useState<MemberWithRelations[]>([])
  const [ranks,      setRanks]      = useState<Rank[]>([])
  const [promotions, setPromotions] = useState<PromotionWithRelations[]>([])
  const [loading,    setLoading]    = useState(true)

  const [selMember,   setSelMember]   = useState('')
  const [toRank,      setToRank]      = useState('')
  const [changeType,  setChangeType]  = useState<'promotion' | 'demotion' | 'reset'>('promotion')
  const [promoDate,   setPromoDate]   = useState('')
  const [promoNotes,  setPromoNotes]  = useState('')
  const [saving,      setSaving]      = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: m }, { data: r }, { data: p }] = await Promise.all([
      supabase.from('members').select('*, rank:ranks(*), company:companies(*)').eq('is_active', true).order('display_name'),
      supabase.from('ranks').select('*').order('order_index'),
      supabase.from('promotions').select('*, member:members(display_name), from_rank:ranks!promotions_from_rank_id_fkey(name), to_rank:ranks!promotions_to_rank_id_fkey(name)').order('created_at', { ascending: false }).limit(100),
    ])
    setMembers((m ?? []) as MemberWithRelations[])
    setRanks((r ?? []) as Rank[])
    setPromotions((p ?? []) as PromotionWithRelations[])
    setLoading(false)
  }, [supabase])

  useEffect(() => { void load() }, [load])

  async function logPromotion() {
    if (!selMember || !toRank) return
    setSaving(true)
    const res = await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: selMember, to_rank_id: toRank, change_type: changeType, promotion_date: promoDate || null, notes: promoNotes || null }),
    })
    setSaving(false)
    if (!res.ok) { toast({ title: 'Error', variant: 'destructive' }); return }
    toast({ title: 'Promotion logged' })
    setSelMember(''); setToRank(''); setPromoDate(''); setPromoNotes('')
    void load()
  }

  const currentRank = members.find(m => m.id === selMember)?.rank

  return (
    <div>
      {/* Log form */}
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>Log Rank Change</h2>
      <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '32px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
        <div style={{ gridColumn: 'span 2' }}>
          {fieldLabel('Member')}
          <MemberCombobox members={members} value={selMember} onChange={setSelMember} placeholder="Select member…" />
        </div>
        {currentRank && (
          <div>{fieldLabel('Current Rank')}<div style={{ ...inputStyle, color: 'var(--color-fade)', cursor: 'default', background: 'var(--color-dim)' }}>{currentRank.name}</div></div>
        )}
        <div>
          {fieldLabel('To Rank')}
          <select style={selectStyle} value={toRank} onChange={e => setToRank(e.target.value)}>
            <option value="">Select rank…</option>
            {ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div>
          {fieldLabel('Type')}
          <select style={selectStyle} value={changeType} onChange={e => setChangeType(e.target.value as any)}>
            <option value="promotion">Promotion</option>
            <option value="demotion">Demotion</option>
            <option value="reset">Reset</option>
          </select>
        </div>
        <div>{fieldLabel('Date')}<input type="date" style={inputStyle} value={promoDate} onChange={e => setPromoDate(e.target.value)} /></div>
        <div style={{ gridColumn: 'span 2' }}>{fieldLabel('Notes')}<input style={inputStyle} value={promoNotes} onChange={e => setPromoNotes(e.target.value)} /></div>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}><button onClick={() => void logPromotion()} disabled={saving || !selMember || !toRank} style={{ ...btnRed, width: '100%', padding: '9px' }}>{saving ? '…' : 'Log Promotion'}</button></div>
      </div>

      {/* History */}
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>Promotion History</h2>
      {loading ? <div style={monoSm}>Loading…</div> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Member', 'From', 'To', 'Type', 'Date', 'Notes'].map(c => <th key={c} style={headCell}>{c}</th>)}</tr></thead>
            <tbody>
              {promotions.map(p => (
                <tr key={p.id}>
                  <td style={bodyCell}>{(p.member as any)?.display_name ?? '—'}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{p.from_rank?.name ?? '—'}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{p.to_rank?.name ?? '—'}</td>
                  <td style={bodyCell}><span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 6px', background: p.change_type === 'promotion' ? 'rgba(185,28,28,0.2)' : 'var(--color-dim)', color: p.change_type === 'promotion' ? 'var(--color-red)' : 'var(--color-fade)' }}>{p.change_type}</span></td>
                  <td style={{ ...bodyCell, ...monoSm, whiteSpace: 'nowrap' }}>{p.promotion_date ? new Date(p.promotion_date).toLocaleDateString() : '—'}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{p.notes ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Announcements
// ══════════════════════════════════════════════════════════════
function AnnouncementsTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [items,   setItems]   = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [title,   setTitle]   = useState('')
  const [body,    setBody]    = useState('')
  const [pinned,  setPinned]  = useState(false)
  const [saving,  setSaving]  = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('announcements').select('*').order('is_pinned', { ascending: false }).order('created_at', { ascending: false })
    setItems((data ?? []) as Announcement[])
    setLoading(false)
  }, [supabase])

  useEffect(() => { void load() }, [load])

  async function create() {
    if (!title || !body) return
    setSaving(true)
    const { error } = await supabase.from('announcements').insert({ title, body, is_pinned: pinned })
    setSaving(false)
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return }
    toast({ title: 'Announcement created' })
    setTitle(''); setBody(''); setPinned(false)
    void load()
  }

  async function save() {
    if (!editing) return
    setSaving(true)
    const { error } = await supabase.from('announcements').update({ title: editing.title, body: editing.body, is_pinned: editing.is_pinned }).eq('id', editing.id)
    setSaving(false)
    if (error) { toast({ title: 'Error', variant: 'destructive' }); return }
    toast({ title: 'Updated' })
    setEditing(null)
    void load()
  }

  async function del(id: string) {
    if (!confirm('Delete this announcement?')) return
    await supabase.from('announcements').delete().eq('id', id)
    void load()
  }

  async function togglePin(a: Announcement) {
    await supabase.from('announcements').update({ is_pinned: !a.is_pinned }).eq('id', a.id)
    void load()
  }

  return (
    <div>
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>New Announcement</h2>
      <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '28px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {fieldLabel('Title')}
        <input style={inputStyle} value={title} onChange={e => setTitle(e.target.value)} />
        {fieldLabel('Body')}
        <textarea rows={4} style={{ ...inputStyle, resize: 'vertical' }} value={body} onChange={e => setBody(e.target.value)} />
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <label style={{ display: 'flex', gap: '8px', alignItems: 'center', ...monoSm, cursor: 'pointer' }}>
            <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} /> Pin to top
          </label>
          <button onClick={() => void create()} disabled={saving || !title || !body} style={btnRed}>{saving ? '…' : 'Post'}</button>
        </div>
      </div>

      {loading ? <div style={monoSm}>Loading…</div> : items.map(a => (
        <div key={a.id} style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', marginBottom: '10px' }}>
          {editing?.id === a.id ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input style={inputStyle} value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} />
              <textarea rows={3} style={{ ...inputStyle, resize: 'vertical' }} value={editing.body} onChange={e => setEditing({ ...editing, body: e.target.value })} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => void save()} disabled={saving} style={{ ...btnRed, padding: '6px 16px' }}>{saving ? '…' : 'Save'}</button>
                <button onClick={() => setEditing(null)} style={btnOutline}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  {a.is_pinned && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--color-red)', letterSpacing: '0.1em', marginBottom: '4px', display: 'block' }}>◆ PINNED</span>}
                  <h3 style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--color-white)', margin: 0 }}>{a.title}</h3>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => void togglePin(a)} style={{ ...btnOutline, padding: '4px 8px' }}>{a.is_pinned ? 'Unpin' : 'Pin'}</button>
                  <button onClick={() => setEditing(a)} style={{ ...btnOutline, padding: '4px 8px' }}>Edit</button>
                  <button onClick={() => void del(a.id)} style={{ ...btnOutline, padding: '4px 8px', color: 'var(--color-red)' }}>Del</button>
                </div>
              </div>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-fade)', margin: 0 }}>{a.body.slice(0, 200)}{a.body.length > 200 ? '…' : ''}</p>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Weekly Report
// ══════════════════════════════════════════════════════════════
function WeeklyReportTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()).toISOString().split('T')[0])
  const [data,      setData]      = useState<any>(null)
  const [loading,   setLoading]   = useState(false)
  const [copied,    setCopied]    = useState(false)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    const ws   = new Date(weekStart)
    const we   = getWeekEnd(ws)
    const wsStr = ws.toISOString().split('T')[0]
    const weStr = we.toISOString().split('T')[0]

    const [{ data: events }, { data: entries }] = await Promise.all([
      supabase.from('events').select('id, name, event_date, region, event_type').gte('event_date', wsStr).lte('event_date', weStr),
      supabase.from('kill_entries').select('kills, member_id, event_id, member:members(id, display_name, rank:ranks(name), company:companies(id, name)), event:events(event_date, week_start)').gte('event.event_date', wsStr).lte('event.event_date', weStr),
    ])

    const totalKills   = (entries ?? []).reduce((s: number, e: any) => s + e.kills, 0)
    const memberMap: Record<string, { name: string; kills: number; company: string }> = {}
    for (const e of (entries ?? [])) {
      const m = e.member as any; if (!m) continue
      const id = m.id as string
      if (!memberMap[id]) memberMap[id] = { name: m.display_name, kills: 0, company: m.company?.name ?? '—' }
      memberMap[id].kills += e.kills
    }
    const sorted = Object.values(memberMap).sort((a, b) => b.kills - a.kills)
    setData({ events: events ?? [], entries: entries ?? [], total: totalKills, sorted, wsStr, weStr })
    setLoading(false)
  }, [supabase, weekStart])

  function generateText() {
    if (!data) return ''
    const ws = new Date(data.wsStr)
    const we = new Date(data.weStr)
    const lines = [
      `◆◆◆ RANGER NEWS — WEEK OF ${ws.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()} ◆◆◆`,
      '',
      `EVENTS THIS WEEK: ${data.events.length}`,
      ...data.events.map((e: any) => `  • ${new Date(e.event_date).toLocaleDateString('en', { weekday: 'long' }).toUpperCase()} ${e.name} [${e.region}]`),
      '',
      `TOTAL REGIMENT KILLS: ${data.total}`,
      '',
      'LEADERBOARD:',
      ...data.sorted.slice(0, 10).map((m: any, i: number) => `  ${i + 1}. ${m.name} — ${m.kills} kills (${m.company})`),
      '',
      `Report generated ${new Date().toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}`,
    ]
    return lines.join('\n')
  }

  function copy() {
    void navigator.clipboard.writeText(generateText()).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000)
      toast({ title: 'Copied to clipboard' })
    })
  }

  return (
    <div>
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>Weekly Report</h2>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div>
          {fieldLabel('Week Starting')}
          <input type="date" style={{ ...inputStyle, width: 'auto' }} value={weekStart} onChange={e => setWeekStart(e.target.value)} />
        </div>
        <button onClick={() => void fetchReport()} disabled={loading} style={btnRed}>{loading ? 'Loading…' : 'Generate'}</button>
        {data && <button onClick={copy} style={btnOutline}>{copied ? '✓ Copied' : 'Copy to Clipboard'}</button>}
      </div>

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '20px' }}>
            {[
              { label: 'Events', value: data.events.length },
              { label: 'Total Kills', value: data.total },
              { label: 'Attendees', value: Object.keys(data.sorted).length },
            ].map(({ label, value }) => (
              <div key={label} style={{ padding: '14px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
                <div style={{ ...monoSm, fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-fader)', marginBottom: '6px' }}>{label}</div>
                <div style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '32px', color: 'var(--color-white)', lineHeight: 1 }}>{value}</div>
              </div>
            ))}
          </div>
          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fade)', background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '16px', overflowX: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {generateText()}
          </pre>
        </>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Exports
// ══════════════════════════════════════════════════════════════
function ExportsTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [events,    setEvents]    = useState<Event[]>([])
  const [selEvent,  setSelEvent]  = useState('')
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()).toISOString().split('T')[0])
  const [loading,   setLoading]   = useState(false)

  useEffect(() => {
    supabase.from('events').select('id, name, event_date').order('event_date', { ascending: false }).then(({ data }) => setEvents((data ?? []) as Event[]))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function exportEventCSV() {
    if (!selEvent) return
    setLoading(true)
    const { data } = await supabase
      .from('kill_entries')
      .select('kills, member:members(display_name, rank:ranks(name), company:companies(name))')
      .eq('event_id', selEvent)
      .order('kills', { ascending: false })
    setLoading(false)
    if (!data) return
    const { utils, writeFile } = await import('xlsx')
    const rows = (data as any[]).map((e: any) => ({ Name: (e.member as any)?.display_name ?? '', Rank: (e.member as any)?.rank?.name ?? '', Company: (e.member as any)?.company?.name ?? '', Kills: e.kills }))
    const wb = utils.book_new()
    utils.book_append_sheet(wb, utils.json_to_sheet(rows), 'Kills')
    writeFile(wb, `event-kills-${selEvent.slice(0, 8)}.csv`)
  }

  async function exportWeeklyXLSX() {
    setLoading(true)
    const ws   = new Date(weekStart)
    const we   = getWeekEnd(ws)
    const wsStr = ws.toISOString().split('T')[0]
    const weStr = we.toISOString().split('T')[0]
    const [{ data: events }, { data: entries }] = await Promise.all([
      supabase.from('events').select('id, name, event_date, region, event_type').gte('event_date', wsStr).lte('event_date', weStr),
      supabase.from('kill_entries').select('kills, member_id, event_id, member:members(display_name, rank:ranks(name), company:companies(name)), event:events(name, event_date)').gte('event.event_date', wsStr).lte('event.event_date', weStr),
    ])
    setLoading(false)
    const { utils, writeFile } = await import('xlsx')
    const wb = utils.book_new()
    const memberMap: Record<string, { name: string; company: string; kills: number }> = {}
    for (const e of (entries ?? [])) {
      const m = (e as any).member as any; if (!m) continue
      const id = (e as any).member_id as string
      if (!memberMap[id]) memberMap[id] = { name: m.display_name, company: m.company?.name ?? '', kills: 0 }
      memberMap[id].kills += (e as any).kills
    }
    const summary = Object.values(memberMap).sort((a, b) => b.kills - a.kills).map((m, i) => ({ Rank: i + 1, Name: m.name, Company: m.company, Kills: m.kills }))
    const detail  = (entries ?? []).map((e: any) => ({ Event: (e.event as any)?.name ?? '', Date: (e.event as any)?.event_date ?? '', Member: (e.member as any)?.display_name ?? '', Company: (e.member as any)?.company?.name ?? '', Kills: e.kills }))
    utils.book_append_sheet(wb, utils.json_to_sheet(summary), 'Summary')
    utils.book_append_sheet(wb, utils.json_to_sheet(detail),  'Detail')
    writeFile(wb, `weekly-report-${wsStr}.xlsx`)
  }

  async function exportFullHistoryCSV() {
    setLoading(true)
    const { data } = await supabase
      .from('kill_entries')
      .select('kills, created_at, member:members(display_name, rank:ranks(name), company:companies(name)), event:events(name, event_date, region)')
      .order('created_at', { ascending: false })
    setLoading(false)
    if (!data) return
    const { utils, writeFile } = await import('xlsx')
    const rows = (data as any[]).map((e: any) => ({
      Event: (e.event as any)?.name ?? '',
      Date:  (e.event as any)?.event_date ?? '',
      Region: (e.event as any)?.region ?? '',
      Member: (e.member as any)?.display_name ?? '',
      Rank:   (e.member as any)?.rank?.name ?? '',
      Company: (e.member as any)?.company?.name ?? '',
      Kills:  e.kills,
      Submitted: e.created_at,
    }))
    const wb = utils.book_new()
    utils.book_append_sheet(wb, utils.json_to_sheet(rows), 'History')
    writeFile(wb, 'trr-full-history.csv')
  }

  return (
    <div>
      <h2 className="sec-head" style={{ marginBottom: '20px' }}>Exports</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '500px' }}>
        {/* Event CSV */}
        <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
          {fieldLabel('Event CSV')}
          <select style={{ ...selectStyle, marginBottom: '10px' }} value={selEvent} onChange={e => setSelEvent(e.target.value)}>
            <option value="">Select event…</option>
            {events.map(e => <option key={e.id} value={e.id}>{new Date(e.event_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })} — {e.name}</option>)}
          </select>
          <button onClick={() => void exportEventCSV()} disabled={!selEvent || loading} style={selEvent && !loading ? btnRed : { ...btnRed, background: 'var(--color-dim)', cursor: 'not-allowed' }}>
            {loading ? '…' : 'Download Event CSV'}
          </button>
        </div>

        {/* Weekly XLSX */}
        <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
          {fieldLabel('Weekly XLSX')}
          <input type="date" style={{ ...inputStyle, marginBottom: '10px' }} value={weekStart} onChange={e => setWeekStart(e.target.value)} />
          <button onClick={() => void exportWeeklyXLSX()} disabled={loading} style={!loading ? btnRed : { ...btnRed, background: 'var(--color-dim)', cursor: 'not-allowed' }}>
            {loading ? '…' : 'Download Weekly XLSX'}
          </button>
        </div>

        {/* Full history */}
        <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
          {fieldLabel('Full History CSV')}
          <p style={{ ...monoSm, marginBottom: '10px', fontSize: '10px' }}>All kill entries ever recorded.</p>
          <button onClick={() => void exportFullHistoryCSV()} disabled={loading} style={!loading ? btnRed : { ...btnRed, background: 'var(--color-dim)', cursor: 'not-allowed' }}>
            {loading ? '…' : 'Download Full History'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// TAB: Audit Log
// ══════════════════════════════════════════════════════════════
function AuditLogTab({ supabase }: { supabase: ReturnType<typeof createBrowserClient> }) {
  const [logs,    setLogs]    = useState<AuditLogWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [page,    setPage]    = useState(0)
  const [total,   setTotal]   = useState(0)

  const PAGE_SIZE = 50

  const load = useCallback(async () => {
    setLoading(true)
    const from = page * PAGE_SIZE
    const to   = from + PAGE_SIZE - 1
    const [{ data }, { count }] = await Promise.all([
      supabase.from('audit_log').select('*, performed_by:members(display_name)').order('created_at', { ascending: false }).range(from, to),
      supabase.from('audit_log').select('id', { count: 'exact', head: true }),
    ])
    setLogs((data ?? []) as AuditLogWithRelations[])
    setTotal(count ?? 0)
    setLoading(false)
  }, [supabase, page])

  useEffect(() => { void load() }, [load])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div>
      <h2 className="sec-head" style={{ marginBottom: '14px' }}>Audit Log</h2>
      {loading ? <div style={monoSm}>Loading…</div> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Time', 'Admin', 'Action', 'Table', 'Record'].map(c => <th key={c} style={headCell}>{c}</th>)}</tr></thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td style={{ ...bodyCell, ...monoSm, whiteSpace: 'nowrap', fontSize: '10px' }}>{new Date(log.created_at).toLocaleString()}</td>
                  <td style={{ ...bodyCell, ...monoSm }}>{(log.performed_by as any)?.display_name ?? '—'}</td>
                  <td style={bodyCell}><span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '2px 8px', background: 'rgba(185,28,28,0.15)', color: 'var(--color-red)', letterSpacing: '0.08em' }}>{log.action}</span></td>
                  <td style={{ ...bodyCell, ...monoSm }}>{log.target_table}</td>
                  <td style={{ ...bodyCell, ...monoSm, fontSize: '10px' }}>{log.target_record_id?.slice(0, 8) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '20px' }}>
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={btnOutline}>← Prev</button>
              <span style={{ ...monoSm, display: 'flex', alignItems: 'center', padding: '0 12px' }}>{page + 1} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} style={btnOutline}>Next →</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

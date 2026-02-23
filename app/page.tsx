import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import TickerBar from '@/components/TickerBar'
import HomeClient from '@/app/HomeClient'
import type { LeaderboardEntry, CompanyStats, Event, Announcement } from '@/lib/types/database'
import { getWeekStart } from '@/lib/utils/weekUtils'

export const revalidate = 60

export default async function HomePage() {
  const supabase = createServerClient()

  const weekStart = getWeekStart(new Date())
  const weekEnd   = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const weekStartStr = weekStart.toISOString().split('T')[0]
  const weekEndStr   = weekEnd.toISOString().split('T')[0]

  // Fetch all data in parallel
  const [
    { data: killEntriesRaw },
    { data: eventsRaw },
    { data: announcementsRaw },
    { data: allMembers },
    { data: companies },
  ] = await Promise.all([
    supabase
      .from('kill_entries')
      .select('kills, member_id, event_id, member:members(id, display_name, rank:ranks(id, name, order_index), company:companies(id, name, description)), event:events(week_start)')
      .eq('event.week_start', weekStartStr),
    supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: false })
      .limit(5),
    supabase
      .from('announcements')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(3),
    supabase
      .from('members')
      .select('join_date')
      .eq('is_active', true),
    supabase
      .from('companies')
      .select('id, name'),
  ])

  // Total kills this week
  const weekEntries = (killEntriesRaw ?? []).filter((e: any) => e.event?.week_start === weekStartStr)
  const totalKills  = weekEntries.reduce((sum: number, e: any) => sum + (e.kills ?? 0), 0)

  // Top performer this week
  const killsByMember: Record<string, { name: string; kills: number }> = {}
  for (const entry of weekEntries) {
    const m = entry.member as any
    if (!m) continue
    const id = m.id as string
    if (!killsByMember[id]) killsByMember[id] = { name: m.display_name as string, kills: 0 }
    killsByMember[id].kills += entry.kills as number
  }
  const topPerformerEntry = Object.values(killsByMember).sort((a, b) => b.kills - a.kills)[0]
  const topPerformer      = topPerformerEntry ? `${topPerformerEntry.name} (${topPerformerEntry.kills})` : null

  // Next upcoming event
  const now      = new Date()
  const upcoming = (eventsRaw ?? []).find((e: any) => new Date(e.event_date) >= now)
  const nextEventName = upcoming ? (upcoming as any).name as string : null

  // Leaderboard entries for this week
  const leaderboardMap: Record<string, LeaderboardEntry> = {}
  for (const entry of weekEntries) {
    const m = entry.member as any
    if (!m) continue
    const id = m.id as string
    if (!leaderboardMap[id]) {
      leaderboardMap[id] = {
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
    leaderboardMap[id].total_kills += entry.kills as number
    leaderboardMap[id].events_attended += 1
  }
  const leaderboardEntries: LeaderboardEntry[] = Object.values(leaderboardMap)
    .sort((a, b) => b.total_kills - a.total_kills)
    .slice(0, 10)
    .map((e, i) => ({
      ...e,
      kills_per_event: e.events_attended > 0 ? +(e.total_kills / e.events_attended).toFixed(1) : 0,
      position: i + 1,
    }))

  // Company stats for this week
  const companyKills: Record<string, { name: string; kills: number; members: Set<string> }> = {}
  for (const company of (companies ?? [])) {
    companyKills[company.id] = { name: company.name, kills: 0, members: new Set() }
  }
  for (const entry of weekEntries) {
    const m = entry.member as any
    if (!m?.company?.id) continue
    const cid = m.company.id as string
    if (companyKills[cid]) {
      companyKills[cid].kills += entry.kills as number
      companyKills[cid].members.add(m.id as string)
    }
  }
  const companyStats: CompanyStats[] = Object.entries(companyKills)
    .map(([company_id, c]) => ({
      company_id,
      company_name:        c.name,
      total_kills:         c.kills,
      member_count:        c.members.size,
      avg_kills_per_event: 0, // simplified for home page
    }))
    .sort((a, b) => b.total_kills - a.total_kills)

  // Regiment establishment date
  const joinDates      = (allMembers ?? []).map((m: any) => m.join_date).filter(Boolean) as string[]
  const establishedAt  = joinDates.length > 0 ? joinDates.sort()[0] : null

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <TickerBar totalKills={totalKills} nextEventName={nextEventName} topPerformer={topPerformer} />
      <main style={{ flex: 1 }}>
        <HomeClient
          leaderboardEntries={leaderboardEntries}
          companyStats={companyStats}
          recentEvents={(eventsRaw ?? []) as Event[]}
          announcements={(announcementsRaw ?? []) as Announcement[]}
          totalKills={totalKills}
          establishedAt={establishedAt}
          weekStartStr={weekStartStr}
        />
      </main>
      <Footer />
    </div>
  )
}

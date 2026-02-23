import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import StatsClient from '@/app/stats/StatsClient'
import type { WeeklyStats, CompanyStats } from '@/lib/types/database'
import { getWeekStart } from '@/lib/utils/weekUtils'

export const revalidate = 300

export default async function StatsPage() {
  const supabase = createServerClient()

  // Generate last 8 week-start dates
  const weekStarts: string[] = []
  for (let i = 0; i < 8; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i * 7)
    weekStarts.push(getWeekStart(d).toISOString().split('T')[0])
  }

  const [
    { data: killEntriesRaw },
    { data: membersRaw },
    { data: companiesRaw },
    { data: eventsRaw },
  ] = await Promise.all([
    supabase
      .from('kill_entries')
      .select('kills, member_id, event_id, event:events(event_date, week_start), member:members(id, display_name, rank:ranks(name), company:companies(id, name))'),
    supabase
      .from('members')
      .select('id, display_name, rank:ranks(name)')
      .eq('is_active', true),
    supabase
      .from('companies')
      .select('id, name'),
    supabase
      .from('events')
      .select('id, week_start'),
  ])

  const allEntries = (killEntriesRaw ?? []) as any[]

  // Build weekly stats
  const weeklyStats: WeeklyStats[] = weekStarts.map(ws => {
    const weekEntries = allEntries.filter(e => e.event?.week_start === ws)
    const eventIds    = [...new Set(weekEntries.map((e: any) => e.event_id as string))]
    const memberIds   = [...new Set(weekEntries.map((e: any) => e.member_id as string))]
    const total       = weekEntries.reduce((s: number, e: any) => s + (e.kills as number), 0)

    // Top killer for this week
    const km: Record<string, { name: string; kills: number }> = {}
    for (const e of weekEntries) {
      const id = e.member_id as string
      const n  = (e.member as any)?.display_name as string ?? ''
      if (!km[id]) km[id] = { name: n, kills: 0 }
      km[id].kills += e.kills as number
    }
    const topEntry = Object.values(km).sort((a, b) => b.kills - a.kills)[0]

    return {
      week_start:       ws,
      total_kills:      total,
      events_held:      eventIds.length,
      unique_attendees: memberIds.length,
      top_killer_name:  topEntry?.name ?? null,
      top_killer_kills: topEntry?.kills ?? null,
    }
  })

  // Company stats (all-time)
  const companyKillMap: Record<string, { name: string; kills: number; members: Set<string>; events: Set<string> }> = {}
  for (const company of (companiesRaw ?? [])) {
    companyKillMap[company.id] = { name: company.name, kills: 0, members: new Set(), events: new Set() }
  }
  for (const e of allEntries) {
    const cid = (e.member as any)?.company?.id as string
    if (!cid || !companyKillMap[cid]) continue
    companyKillMap[cid].kills += e.kills as number
    companyKillMap[cid].members.add(e.member_id as string)
    companyKillMap[cid].events.add(e.event_id as string)
  }
  const companyStats: CompanyStats[] = Object.entries(companyKillMap).map(([id, c]) => ({
    company_id:          id,
    company_name:        c.name,
    total_kills:         c.kills,
    member_count:        c.members.size,
    avg_kills_per_event: c.events.size > 0 ? +(c.kills / c.events.size).toFixed(1) : 0,
  })).sort((a, b) => b.total_kills - a.total_kills)

  // Top performers
  const allTimeMemberKills: Record<string, { name: string; kills: number; events: number; member_id: string }> = {}
  for (const e of allEntries) {
    const id   = e.member_id as string
    const name = (e.member as any)?.display_name as string ?? ''
    if (!allTimeMemberKills[id]) allTimeMemberKills[id] = { name, kills: 0, events: 0, member_id: id }
    allTimeMemberKills[id].kills  += e.kills as number
    allTimeMemberKills[id].events += 1
  }

  const sortedByKills  = Object.values(allTimeMemberKills).sort((a, b) => b.kills - a.kills)
  const sortedByRatio  = Object.values(allTimeMemberKills).filter(m => m.events >= 3).sort((a, b) => (b.kills / b.events) - (a.kills / a.events))
  const sortedByEvents = Object.values(allTimeMemberKills).sort((a, b) => b.events - a.events)

  const topKiller    = sortedByKills[0]    ? { name: sortedByKills[0].name,    kills:  sortedByKills[0].kills,                                     member_id: sortedByKills[0].member_id  } : null
  const highestRatio = sortedByRatio[0]    ? { name: sortedByRatio[0].name,    ratio:  sortedByRatio[0].kills / sortedByRatio[0].events,           member_id: sortedByRatio[0].member_id  } : null
  const mostEvents   = sortedByEvents[0]   ? { name: sortedByEvents[0].name,   events: sortedByEvents[0].events,                                   member_id: sortedByEvents[0].member_id } : null

  const allTime = {
    total_kills:         allEntries.reduce((s: number, e: any) => s + (e.kills as number), 0),
    total_events:        (eventsRaw ?? []).length,
    total_members:       (membersRaw ?? []).length,
    avg_kills_per_event: (eventsRaw ?? []).length > 0
      ? +(allEntries.reduce((s: number, e: any) => s + (e.kills as number), 0) / (eventsRaw ?? []).length).toFixed(1)
      : 0,
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '1000px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '8px' }}>Regiment Statistics</h1>
        <p className="sec-sub" style={{ marginBottom: '32px' }}>Performance data and trends</p>
        <StatsClient
          weeklyStats={weeklyStats}
          companyStats={companyStats}
          topKiller={topKiller}
          highestRatio={highestRatio}
          mostEvents={mostEvents}
          allTime={allTime}
        />
      </main>
      <Footer />
    </div>
  )
}

import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import EventsClient from '@/app/events/EventsClient'
import type { Event } from '@/lib/types/database'

export const revalidate = 60

export default async function EventsPage() {
  const supabase = createServerClient()

  const [{ data: eventsRaw }, { count }] = await Promise.all([
    supabase
      .from('events')
      .select('*, kill_entries(kills)')
      .order('event_date', { ascending: false })
      .range(0, 19),
    supabase
      .from('events')
      .select('id', { count: 'exact', head: true }),
  ])

  const events = (eventsRaw ?? []).map((e: any) => ({
    ...e,
    total_kills:    (e.kill_entries ?? []).reduce((s: number, ke: any) => s + ke.kills, 0),
    attendee_count: (e.kill_entries ?? []).length,
    kill_entries:   undefined,
  }))

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '800px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '24px' }}>Events</h1>
        <EventsClient
          initialEvents={events as Array<Event & { total_kills: number; attendee_count: number }>}
          totalCount={count ?? 0}
        />
      </main>
      <Footer />
    </div>
  )
}

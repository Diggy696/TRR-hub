import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SubmitClient from '@/app/submit/SubmitClient'
import type { Event, MemberWithRelations } from '@/lib/types/database'

export const dynamic = 'force-dynamic'

export default async function SubmitPage() {
  const supabase = createServerClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) redirect('/login')

  const { data: currentMember } = await supabase
    .from('members')
    .select('*, rank:ranks(*), company:companies(*)')
    .eq('auth_user_id', session.user.id)
    .single()

  if (!currentMember) redirect('/link-account')

  const isAdmin = (currentMember as any).is_admin as boolean

  // Events: last 14 days for members, all for admins
  let eventsQuery = supabase
    .from('events')
    .select('*')
    .order('event_date', { ascending: false })

  if (!isAdmin) {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 14)
    eventsQuery = eventsQuery.gte('event_date', cutoff.toISOString().split('T')[0])
  }

  const [{ data: eventsRaw }, { data: allMembersRaw }] = await Promise.all([
    eventsQuery.limit(50),
    isAdmin
      ? supabase.from('members').select('*, rank:ranks(*), company:companies(*)').eq('is_active', true).order('display_name')
      : Promise.resolve({ data: null }),
  ])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '1000px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '8px' }}>Submit Kills</h1>
        <p className="sec-sub" style={{ marginBottom: '28px' }}>Record your performance for a recent event</p>
        <SubmitClient
          events={(eventsRaw ?? []) as Event[]}
          currentMember={currentMember as unknown as MemberWithRelations}
          isAdmin={isAdmin}
          allMembers={(allMembersRaw ?? []) as MemberWithRelations[]}
        />
      </main>
      <Footer />
    </div>
  )
}

import { createServerClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import MembersClient from '@/app/members/MembersClient'
import type { MemberWithRelations } from '@/lib/types/database'

export const revalidate = 60

export default async function MembersPage() {
  const supabase = createServerClient()

  const [{ data: membersRaw }, { data: companies }] = await Promise.all([
    supabase
      .from('members')
      .select('*, rank:ranks(*), company:companies(*)')
      .eq('is_active', true)
      .order('display_name'),
    supabase
      .from('companies')
      .select('id, name')
      .order('name'),
  ])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-black)' }}>
      <Header />
      <main style={{ flex: 1, maxWidth: '1100px', margin: '0 auto', width: '100%', padding: '32px 24px' }}>
        <h1 className="sec-head" style={{ marginBottom: '8px' }}>Roster</h1>
        <p className="sec-sub" style={{ marginBottom: '28px' }}>Active members of the regiment</p>
        <MembersClient
          members={(membersRaw ?? []) as MemberWithRelations[]}
          companies={(companies ?? []) as Array<{ id: string; name: string }>}
        />
      </main>
      <Footer />
    </div>
  )
}

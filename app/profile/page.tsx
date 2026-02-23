import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'

export default async function ProfilePage() {
  const supabase = createServerClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  const { data: member } = await supabase
    .from('members')
    .select('id')
    .eq('auth_user_id', session.user.id)
    .single()

  if (!member) {
    redirect('/link-account')
  }

  redirect(`/members/${member.id}`)
}

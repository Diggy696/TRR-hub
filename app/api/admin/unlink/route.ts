import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient, createServerClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// Helper: verify the calling user is an admin member.
// ---------------------------------------------------------------------------
async function requireAdmin(
  req: NextRequest
): Promise<{ callerMemberId: string; authUserId: string } | NextResponse> {
  const supabase = await createServerClient();
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();
  const { data: member, error: memberError } = await service
    .from('members')
    .select('id, is_admin')
    .eq('auth_user_id', session.user.id)
    .maybeSingle();

  if (memberError || !member) {
    return NextResponse.json({ error: 'Member record not found' }, { status: 403 });
  }

  if (!member.is_admin) {
    return NextResponse.json({ error: 'Forbidden: admin only' }, { status: 403 });
  }

  return { callerMemberId: member.id as string, authUserId: session.user.id };
}

// ---------------------------------------------------------------------------
// POST /api/admin/unlink — unlink a member's auth account (admin only)
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const authCheck = await requireAdmin(req);
  if (authCheck instanceof NextResponse) return authCheck;

  const { callerMemberId, authUserId } = authCheck;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { member_id } = body as { member_id?: string };

  if (!member_id) {
    return NextResponse.json({ error: 'member_id is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // 2. Fetch the target member's auth_user_id
  const { data: member, error: fetchError } = await service
    .from('members')
    .select('id, auth_user_id, display_name')
    .eq('id', member_id)
    .maybeSingle();

  if (fetchError || !member) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  // 3. Sign out the auth user globally if linked
  if (member.auth_user_id) {
    const { error: signOutError } = await service.auth.admin.signOut(
      member.auth_user_id as string,
      'global'
    );
    if (signOutError) {
      console.error(
        `[POST /api/admin/unlink] signOut error for auth_user_id=${member.auth_user_id}:`,
        signOutError
      );
      // Non-fatal: proceed with unlinking
    }
  }

  // 4. Clear auth-related fields on the member record
  const { data: updatedMember, error: updateError } = await service
    .from('members')
    .update({
      auth_user_id: null,
      discord_username: null,
      auth_method: null,
      invite_sent_at: null,
    })
    .eq('id', member_id)
    .select()
    .single();

  if (updateError) {
    console.error('[POST /api/admin/unlink] update error:', updateError);
    return NextResponse.json({ error: 'Failed to unlink account' }, { status: 500 });
  }

  // 5. Audit log
  await service.from('audit_log').insert({
    action: 'UNLINK_ACCOUNT',
    target_table: 'members',
    target_record_id: member_id,
    old_value: { auth_user_id: member.auth_user_id },
    new_value: {
      auth_user_id: null,
      discord_username: null,
      auth_method: null,
      invite_sent_at: null,
    },
    performed_by: callerMemberId,
    auth_user_id: authUserId,
  });

  return NextResponse.json({ success: true, member: updatedMember }, { status: 200 });
}

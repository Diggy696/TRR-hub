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
// POST /api/admin/invite — send (or resend) an email invite to a member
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

  const { member_id, email } = body as { member_id?: string; email?: string };

  if (!member_id) {
    return NextResponse.json({ error: 'member_id is required' }, { status: 400 });
  }

  if (!email) {
    return NextResponse.json({ error: 'email is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // Fetch the target member to check invite_sent_at
  const { data: member, error: fetchError } = await service
    .from('members')
    .select('id, invite_sent_at, is_active')
    .eq('id', member_id)
    .maybeSingle();

  if (fetchError || !member) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (!member.is_active) {
    return NextResponse.json({ error: 'Cannot invite an inactive member' }, { status: 409 });
  }

  const isResend = !!member.invite_sent_at;
  const auditAction = isResend ? 'RESEND_INVITE' : 'SEND_INVITE';

  // 2. Send invite via Supabase Auth Admin API
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
  const { data: inviteData, error: inviteError } = await service.auth.admin.inviteUserByEmail(
    email,
    {
      redirectTo: `${appUrl}/auth/callback`,
    }
  );

  if (inviteError) {
    console.error('[POST /api/admin/invite] inviteUserByEmail error:', inviteError);
    return NextResponse.json({ error: inviteError.message }, { status: 500 });
  }

  const now = new Date().toISOString();

  // 3. Update member record
  const { data: updatedMember, error: updateError } = await service
    .from('members')
    .update({
      invite_sent_at: now,
      auth_method: 'email',
    })
    .eq('id', member_id)
    .select()
    .single();

  if (updateError) {
    console.error('[POST /api/admin/invite] update error:', updateError);
    // Invite was already sent — return partial success
    return NextResponse.json(
      { warning: 'Invite sent but failed to update member record', inviteData },
      { status: 207 }
    );
  }

  // 4. Audit log
  await service.from('audit_log').insert({
    action: auditAction,
    target_table: 'members',
    target_record_id: member_id,
    old_value: isResend ? { invite_sent_at: member.invite_sent_at } : null,
    new_value: { invite_sent_at: now, auth_method: 'email', email },
    performed_by: callerMemberId,
    auth_user_id: authUserId,
  });

  return NextResponse.json(
    { success: true, action: auditAction, member: updatedMember },
    { status: 200 }
  );
}

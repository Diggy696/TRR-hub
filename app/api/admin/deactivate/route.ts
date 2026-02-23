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
// POST /api/admin/deactivate — deactivate a member (admin only)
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

  // 2. Fetch target member
  const { data: member, error: fetchError } = await service
    .from('members')
    .select('id, is_active, auth_user_id, display_name')
    .eq('id', member_id)
    .maybeSingle();

  if (fetchError || !member) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (!member.is_active) {
    return NextResponse.json({ error: 'Member is already inactive' }, { status: 409 });
  }

  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  // 3. Deactivate member
  const { data: updatedMember, error: updateError } = await service
    .from('members')
    .update({ is_active: false, left_date: today })
    .eq('id', member_id)
    .select()
    .single();

  if (updateError) {
    console.error('[POST /api/admin/deactivate] update error:', updateError);
    return NextResponse.json({ error: 'Failed to deactivate member' }, { status: 500 });
  }

  // 4. Delete auth user if linked
  if (member.auth_user_id) {
    const { error: deleteUserError } = await service.auth.admin.deleteUser(
      member.auth_user_id as string
    );
    if (deleteUserError) {
      console.error(
        `[POST /api/admin/deactivate] deleteUser error for auth_user_id=${member.auth_user_id}:`,
        deleteUserError
      );
      // Non-fatal: member is already deactivated; log and continue
    }
  }

  // 5. Audit log
  await service.from('audit_log').insert({
    action: 'DEACTIVATE_MEMBER',
    target_table: 'members',
    target_record_id: member_id,
    old_value: { is_active: true },
    new_value: { is_active: false, left_date: today },
    performed_by: callerMemberId,
    auth_user_id: authUserId,
  });

  return NextResponse.json({ success: true, member: updatedMember }, { status: 200 });
}

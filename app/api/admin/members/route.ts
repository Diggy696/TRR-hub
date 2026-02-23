import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { createServerClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// Helper: resolve the calling user and verify they are an admin member.
// Returns the member row on success, or a NextResponse on failure.
// ---------------------------------------------------------------------------
async function requireAdmin(
  req: NextRequest
): Promise<{ member: Record<string, unknown> } | NextResponse> {
  const supabase = await createServerClient();
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();
  const { data: member, error: memberError } = await service
    .from('members')
    .select('id, is_admin, is_active')
    .eq('auth_user_id', session.user.id)
    .maybeSingle();

  if (memberError || !member) {
    return NextResponse.json({ error: 'Member record not found' }, { status: 403 });
  }

  if (!member.is_admin) {
    return NextResponse.json({ error: 'Forbidden: admin only' }, { status: 403 });
  }

  return { member };
}

// ---------------------------------------------------------------------------
// POST /api/admin/members — create a new member (admin only)
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const adminCheck = await requireAdmin(req);
  if (adminCheck instanceof NextResponse) return adminCheck;

  const service = createServiceClient();
  const supabase = await createServerClient();
  const { data: { session } } = await supabase.auth.getSession();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { display_name, rank_id, company_id, join_date, is_admin } = body as {
    display_name?: string;
    rank_id?: string;
    company_id?: string;
    join_date?: string;
    is_admin?: boolean;
  };

  if (!display_name) {
    return NextResponse.json({ error: 'display_name is required' }, { status: 400 });
  }

  const insertPayload: Record<string, unknown> = {
    display_name,
    is_active: true,
  };
  if (rank_id !== undefined) insertPayload.rank_id = rank_id;
  if (company_id !== undefined) insertPayload.company_id = company_id;
  if (join_date !== undefined) insertPayload.join_date = join_date;
  if (is_admin !== undefined) insertPayload.is_admin = is_admin;

  const { data: newMember, error: insertError } = await service
    .from('members')
    .insert(insertPayload)
    .select()
    .single();

  if (insertError || !newMember) {
    console.error('[POST /api/admin/members] insert error:', insertError);
    return NextResponse.json({ error: 'Failed to create member' }, { status: 500 });
  }

  // Audit log
  const callerMember = adminCheck.member;
  await service.from('audit_log').insert({
    action: 'ADD_MEMBER',
    target_table: 'members',
    target_record_id: newMember.id,
    new_value: newMember,
    performed_by: callerMember.id,
    auth_user_id: session?.user.id ?? null,
  });

  return NextResponse.json(newMember, { status: 201 });
}

// ---------------------------------------------------------------------------
// PATCH /api/admin/members — update a member (admin, or self-link)
// ---------------------------------------------------------------------------
export async function PATCH(req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { id, ...fields } = body as { id?: string } & Record<string, unknown>;

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // Determine if caller is admin
  const { data: callerMember } = await service
    .from('members')
    .select('id, is_admin')
    .eq('auth_user_id', session.user.id)
    .maybeSingle();

  const isAdmin = callerMember?.is_admin === true;

  // Determine if this is a self-link operation
  const isSelfLink =
    'auth_user_id' in fields && fields.auth_user_id === session.user.id;

  if (!isAdmin && !isSelfLink) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // If not admin, restrict to self-link fields only
  let updatePayload: Record<string, unknown>;
  if (!isAdmin && isSelfLink) {
    const allowedSelfLinkFields = ['auth_user_id', 'discord_username', 'auth_method'];
    updatePayload = {};
    for (const key of allowedSelfLinkFields) {
      if (key in fields) {
        updatePayload[key] = fields[key];
      }
    }
  } else {
    updatePayload = { ...fields };
  }

  // Fetch current member state before update (for audit log)
  const { data: oldMember } = await service
    .from('members')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!oldMember) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  const { data: updatedMember, error: updateError } = await service
    .from('members')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (updateError || !updatedMember) {
    console.error('[PATCH /api/admin/members] update error:', updateError);
    return NextResponse.json({ error: 'Failed to update member' }, { status: 500 });
  }

  // Write audit log
  if (isAdmin) {
    await service.from('audit_log').insert({
      action: 'EDIT_MEMBER',
      target_table: 'members',
      target_record_id: id,
      old_value: oldMember,
      new_value: updatedMember,
      performed_by: callerMember?.id ?? null,
      auth_user_id: session.user.id,
    });
  } else if (isSelfLink) {
    // Self-link: minimal audit entry
    await service.from('audit_log').insert({
      action: 'EDIT_MEMBER',
      target_table: 'members',
      target_record_id: id,
      old_value: { auth_user_id: oldMember.auth_user_id },
      new_value: { auth_user_id: updatedMember.auth_user_id },
      performed_by: updatedMember.id,
      auth_user_id: session.user.id,
    });
  }

  return NextResponse.json(updatedMember, { status: 200 });
}

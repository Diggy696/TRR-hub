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
// POST /api/admin/promotions — log a promotion and update member rank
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

  const {
    member_id,
    to_rank_id,
    change_type,
    notes,
    promotion_date,
    promoted_by,
  } = body as {
    member_id?: string;
    to_rank_id?: string;
    change_type?: string;
    notes?: string;
    promotion_date?: string;
    promoted_by?: string;
  };

  if (!member_id) {
    return NextResponse.json({ error: 'member_id is required' }, { status: 400 });
  }
  if (!to_rank_id) {
    return NextResponse.json({ error: 'to_rank_id is required' }, { status: 400 });
  }
  if (!change_type) {
    return NextResponse.json({ error: 'change_type is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // 2. Get current member rank
  const { data: member, error: memberError } = await service
    .from('members')
    .select('id, rank_id, display_name, is_active')
    .eq('id', member_id)
    .maybeSingle();

  if (memberError || !member) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  const fromRankId = member.rank_id ?? null;
  const effectiveDate = promotion_date ?? new Date().toISOString().split('T')[0];
  const promotedByMemberId = promoted_by ?? callerMemberId;

  // 3. Insert promotion record
  const promotionInsert: Record<string, unknown> = {
    member_id,
    from_rank_id: fromRankId,
    to_rank_id,
    change_type,
    promotion_date: effectiveDate,
    promoted_by: promotedByMemberId,
  };
  if (notes !== undefined) promotionInsert.notes = notes;

  const { data: promotion, error: promotionError } = await service
    .from('promotions')
    .insert(promotionInsert)
    .select()
    .single();

  if (promotionError || !promotion) {
    console.error('[POST /api/admin/promotions] insert promotion error:', promotionError);
    return NextResponse.json({ error: 'Failed to log promotion' }, { status: 500 });
  }

  // 4. Update member's rank
  const { error: updateError } = await service
    .from('members')
    .update({ rank_id: to_rank_id })
    .eq('id', member_id);

  if (updateError) {
    console.error('[POST /api/admin/promotions] update member rank error:', updateError);
    return NextResponse.json({ error: 'Promotion logged but failed to update member rank' }, { status: 207 });
  }

  // 5. Audit log
  await service.from('audit_log').insert({
    action: 'LOG_PROMOTION',
    target_table: 'promotions',
    target_record_id: promotion.id,
    old_value: { rank_id: fromRankId },
    new_value: { rank_id: to_rank_id, promotion },
    performed_by: callerMemberId,
    auth_user_id: authUserId,
  });

  return NextResponse.json(promotion, { status: 201 });
}

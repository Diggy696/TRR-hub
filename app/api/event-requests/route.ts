import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// POST /api/event-requests — submit an event request (authenticated members)
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  // 1. Verify session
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

  const { description, requested_by_member_id } = body as {
    description?: string;
    requested_by_member_id?: string;
  };

  if (!description || typeof description !== 'string' || description.trim().length === 0) {
    return NextResponse.json({ error: 'description is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // Resolve requesting member if not provided
  let memberId = requested_by_member_id ?? null;

  if (!memberId) {
    const { data: member } = await service
      .from('members')
      .select('id')
      .eq('auth_user_id', session.user.id)
      .maybeSingle();

    memberId = member?.id ?? null;
  }

  // 2. Insert event request
  const { data: eventRequest, error: insertError } = await service
    .from('event_requests')
    .insert({
      description: description.trim(),
      requested_by_member_id: memberId,
      auth_user_id: session.user.id,
      status: 'pending',
    })
    .select()
    .single();

  if (insertError || !eventRequest) {
    console.error('[POST /api/event-requests] insert error:', insertError);
    return NextResponse.json({ error: 'Failed to submit event request' }, { status: 500 });
  }

  return NextResponse.json(eventRequest, { status: 201 });
}

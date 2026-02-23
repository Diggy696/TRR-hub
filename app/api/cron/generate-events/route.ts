import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// GET /api/cron/generate-events
// Called by a cron scheduler (e.g. Vercel Cron) once per day.
// Generates event instances from active recurring templates for today.
// ---------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  // 1. Validate CRON_SECRET
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  // 2. Determine today's day of week (0=Sunday ... 6=Saturday) in UTC
  const now = new Date();
  const dayOfWeek = now.getUTCDay();
  const todayDate = now.toISOString().split('T')[0]; // YYYY-MM-DD

  // 3. Fetch active recurring templates scheduled for today
  const { data: templates, error: templatesError } = await service
    .from('recurring_event_templates')
    .select('id, name, region, event_type, day_of_week')
    .eq('is_active', true)
    .eq('day_of_week', dayOfWeek);

  if (templatesError) {
    console.error('[cron/generate-events] fetch templates error:', templatesError);
    return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 });
  }

  if (!templates || templates.length === 0) {
    return NextResponse.json({ created: 0, skipped: 0, message: 'No templates for today' }, { status: 200 });
  }

  let created = 0;
  let skipped = 0;

  // 4. For each template, check for an existing event and create if missing
  for (const template of templates) {
    const { data: existing, error: existingError } = await service
      .from('events')
      .select('id')
      .eq('template_id', template.id)
      .eq('event_date', todayDate)
      .maybeSingle();

    if (existingError) {
      console.error(
        `[cron/generate-events] check existing error for template ${template.id}:`,
        existingError
      );
      // Skip this template on error rather than failing the whole run
      skipped++;
      continue;
    }

    if (existing) {
      skipped++;
      continue;
    }

    // 5. Insert the event instance
    const { error: insertError } = await service.from('events').insert({
      name: template.name,
      event_date: todayDate,
      region: template.region,
      event_type: template.event_type,
      is_recurring_generated: true,
      template_id: template.id,
    });

    if (insertError) {
      console.error(
        `[cron/generate-events] insert error for template ${template.id}:`,
        insertError
      );
      skipped++;
    } else {
      created++;
    }
  }

  return NextResponse.json({ created, skipped }, { status: 200 });
}

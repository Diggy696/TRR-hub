import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createServerClient();

  // 1. Exchange authorization code for session
  const { data: sessionData, error: sessionError } = await supabase.auth.exchangeCodeForSession(code);

  if (sessionError || !sessionData?.session) {
    console.error('[auth/callback] exchangeCodeForSession error:', sessionError);
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const { session } = sessionData;
  const userId = session.user.id;
  const provider = session.user.app_metadata?.provider as string | undefined;

  // 2. Discord guild membership check
  if (provider === 'discord') {
    const providerId = session.user.user_metadata?.provider_id as string | undefined;

    if (!providerId) {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=not_in_server`);
    }

    const guildId = process.env.DISCORD_GUILD_ID;
    const botToken = process.env.DISCORD_BOT_TOKEN;

    if (!guildId || !botToken) {
      console.error('[auth/callback] Missing DISCORD_GUILD_ID or DISCORD_BOT_TOKEN env vars');
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=server_error`);
    }

    const discordRes = await fetch(
      `https://discord.com/api/v10/guilds/${guildId}/members/${providerId}`,
      {
        headers: {
          Authorization: `Bot ${botToken}`,
        },
      }
    );

    if (!discordRes.ok) {
      console.warn(
        `[auth/callback] Discord guild check failed for provider_id=${providerId}: ${discordRes.status}`
      );
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=not_in_server`);
    }
  }

  // 3. Check if a member record is linked to this auth user
  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('id, is_active')
    .eq('auth_user_id', userId)
    .maybeSingle();

  if (memberError) {
    console.error('[auth/callback] member lookup error:', memberError);
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=server_error`);
  }

  if (member) {
    if (member.is_active) {
      return NextResponse.redirect(`${origin}/submit`);
    } else {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=inactive`);
    }
  }

  // 4. No linked member found — send to account linking flow
  return NextResponse.redirect(`${origin}/link-account`);
}

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server at localhost:3000
npm run build     # Production build (also catches type errors)
npm run lint      # ESLint
```

There are no tests. Type-checking is done via build: `npm run build` will surface TypeScript errors.

Node.js must be installed before any of the above. On this machine it is not in the Git Bash PATH — use a terminal with Node on PATH (e.g. PowerShell after installing Node, or WSL).

## Architecture

**Stack:** Next.js 14 App Router · TypeScript strict · Supabase (Postgres + Discord OAuth + Realtime) · Tailwind CSS · shadcn/ui · Recharts · SheetJS

### Page pattern
Every data-fetching route follows this split:

```
app/<route>/page.tsx       ← async Server Component: fetches data, passes props
app/<route>/<Name>Client.tsx  ← 'use client': all interactivity, real-time subs
```

The server component imports `createServerClient` from `@/lib/supabase/server` (synchronous — no `await` needed on the function call). Client components use `createBrowserClient` from `@supabase/ssr` directly.

### Supabase clients
- `lib/supabase/server.ts` — `createServerClient()` (anon key, cookie-based session) and `createServiceClient()` (service-role key, bypasses RLS). Never use `createServiceClient` in client components.
- `lib/supabase/client.ts` — re-exports `createBrowserClient` from `@supabase/ssr` for use in `'use client'` components.
- `lib/supabase/middleware.ts` — `updateSession()` used in `middleware.ts` to refresh auth tokens on every request.

### Route protection
`middleware.ts` (root) protects `/submit`, `/profile`, `/link-account` (auth required) and `/admin` (auth + `is_admin = true` on the linked member row). It redirects unauthenticated users to `/login?redirectTo=<path>`.

Admin API routes (`app/api/admin/**`) also independently verify admin status server-side via `requireAdmin()` helper pattern — never rely solely on middleware.

### Auth flow
1. User clicks Discord OAuth or submits email → `/auth/callback`
2. Callback verifies Discord guild membership via Bot API (`/guilds/{GUILD_ID}/members/{userId}`) — email auth skips this
3. Checks if `auth_user_id` on any `members` row matches → redirects to `/submit` (linked) or `/link-account` (unlinked)
4. `/link-account` lets users claim an existing `members` row by setting `auth_user_id`

### Data model key points
- `members` has an `auth_user_id` (nullable FK to Supabase auth). A member can exist without an auth account (unlinked).
- `kill_entries` has a unique constraint on `(member_id, event_id)` → use upsert, not insert, when submitting kills.
- `events` has a `week_start` column auto-populated by DB trigger (`trg_events_week_start`) — never set it manually.
- All tables have RLS enabled. Public can SELECT active members, events, kill_entries, companies, ranks, announcements. Write operations require auth or `is_admin`.

### Name rendering
**Always** use `composeName(rankName, displayName)` from `@/lib/utils/nameUtils` to display member names. Never concatenate rank + name inline. The function accepts `string | null | undefined` for `rankName`.

### Real-time
`kill_entries` table has Supabase Realtime enabled. The home leaderboard (`HomeClient.tsx`) and submit page (`SubmitClient.tsx`) subscribe to changes and rebuild leaderboard state client-side. The subscription pattern:
```ts
supabase.channel('...').on('postgres_changes', { event: '*', schema: 'public', table: 'kill_entries' }, handler).subscribe()
```

### Admin panel
`app/admin/page.tsx` is a single large `'use client'` file with 8 tabs (Members, Events, Kill Entries, Promotions, Announcements, Weekly Report, Exports, Audit Log). All mutations go through API routes under `app/api/admin/`. Every admin mutation writes to the `audit_log` table.

### Design system
CSS custom properties defined in `app/globals.css` — never hardcode hex colors in components:
- `--color-black` `--color-white` `--color-red` `--color-navy` `--color-mid` `--color-dim` `--color-fade` `--color-fader`
- `border-radius: 0 !important` is set globally — zero rounded corners everywhere.
- Fonts: Bebas Neue (`var(--font-display)`) for large numbers/headings, DM Mono (`var(--font-mono)`) for labels/meta, DM Sans for body.
- `.sec-head` / `.sec-sub` utility classes for section headings.

### Environment variables
All 7 required vars are documented in `.env.local.example`:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public, used in client + server
- `SUPABASE_SERVICE_ROLE_KEY` — server only, never expose to client
- `DISCORD_GUILD_ID`, `DISCORD_BOT_TOKEN` — used in auth callback for guild check
- `CRON_SECRET` — Bearer token required by `/api/cron/generate-events`
- `NEXT_PUBLIC_SITE_URL` — used for OAuth redirects

### Cron
`app/api/cron/generate-events/route.ts` — called daily by Vercel cron (configured in `vercel.json`). Requires `Authorization: Bearer {CRON_SECRET}`. Idempotent: skips events that already exist for a given `(template_id, event_date)` pair.

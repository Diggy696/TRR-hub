# The Royal Rangers Regiment Hub

Community management and statistics tracking for The Royal Rangers Holdfast: Nations at War regiment.

**Stack:** Next.js 14 (App Router) · TypeScript · Supabase · Tailwind CSS · shadcn/ui · Recharts · SheetJS

---

## Setup

### 1. Create a Supabase Project

Go to [supabase.com](https://supabase.com) and create a new project. Note your project URL and API keys from **Settings → API**.

### 2. Create a Discord Application

Go to [discord.com/developers/applications](https://discord.com/developers/applications) and create a new application.

### 3. Configure Discord OAuth

In your Discord application, go to **OAuth2 → General**. Add the following redirect URI:

```
https://<your-project>.supabase.co/auth/v1/callback
```

Copy the **Client ID** and **Client Secret**.

In your Supabase project, go to **Authentication → Providers → Discord** and enter the Client ID and Client Secret. Enable the provider.

### 4. Create a Discord Bot

In your Discord application, go to **Bot** and create a bot. Enable the **Server Members Intent** under Privileged Gateway Intents. Copy the **Bot Token**.

Invite the bot to your server with the `View Server Members` permission using the OAuth2 URL generator.

### 5. Run the SQL Migration

In your Supabase project, go to **SQL Editor** and run the contents of:

```
supabase/migrations/001_initial_schema.sql
```

This creates all tables, triggers, RLS policies, and helper functions.

### 6. Run the Seed Data

In the SQL Editor, run:

```
supabase/seed.sql
```

This creates 4 companies, 15 ranks, 5 sample members, 3 recurring templates, 3 events, and sample kill entries.

### 7. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in all values:

```bash
cp .env.local.example .env.local
```

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role key |
| `DISCORD_GUILD_ID` | Right-click your server in Discord → Copy Server ID (enable Developer Mode first) |
| `DISCORD_BOT_TOKEN` | Discord Developer Portal → Your App → Bot → Token |
| `CRON_SECRET` | Generate any random secret string (e.g. `openssl rand -hex 32`) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` for local dev; your Vercel URL in production |

### 8. Install Dependencies

Run from within WSL (Node.js is required):

```bash
npm install
```

### 9. Run Local Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home page should render with the design system.

### 10. Link Your Account

1. Click **Sign In** → **Continue with Discord**
2. Authorize the app — you'll be redirected to `/link-account`
3. Search for your name in the roster and confirm the link
4. You'll be redirected to `/submit`

### 11. Grant Admin Access

In the Supabase SQL Editor, run:

```sql
UPDATE members SET is_admin = true WHERE display_name = 'YourName';
```

Refresh the page — the **Admin** tab will appear in the nav.

### 12. Test the Cron Endpoint

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  http://localhost:3000/api/cron/generate-events
```

Should return `{"generated": N, "date": "YYYY-MM-DD"}`.

### 13. Deploy to Vercel

Connect the repository to Vercel and add all environment variables from `.env.local` in the Vercel dashboard under **Settings → Environment Variables**.

For `NEXT_PUBLIC_SITE_URL`, set it to your production URL (e.g. `https://trr-hub.vercel.app`).

### 14. Configure Vercel Cron

The `vercel.json` at the project root configures a daily cron job at 06:00 UTC that calls `/api/cron/generate-events`. This automatically generates events from active recurring templates each day.

Make sure `CRON_SECRET` is set in Vercel environment variables — Vercel passes it in the `Authorization` header automatically.

### 15. Update Supabase Auth Redirect URLs

In your Supabase project, go to **Authentication → URL Configuration** and add:

- **Site URL:** `https://your-vercel-url.vercel.app`
- **Redirect URLs:** `https://your-vercel-url.vercel.app/auth/callback`

Also update the Discord OAuth redirect URI in the Discord Developer Portal to use your production URL.

### 16. Enable Realtime

In your Supabase project, go to **Database → Replication** and enable realtime for the `kill_entries` table. This powers the live leaderboard on the home page and submit page.

### 17. First Production Login

After deploying, sign in with Discord. If you're the first admin, run the SQL from Step 11 using your production Supabase SQL Editor. You can then manage all members, events, and data from `/admin`.

---

## Project Structure

```
app/
  page.tsx              # Home page (server component)
  HomeClient.tsx        # Home client with real-time leaderboard
  layout.tsx            # Root layout
  globals.css           # Design system (CSS variables, animations)
  admin/                # Admin panel (8 tabs)
  auth/callback/        # OAuth callback handler
  events/               # Events list page
  leaderboard/          # Leaderboard with filters
  link-account/         # Account linking flow
  login/                # Login page (Discord + email)
  members/              # Roster + member profiles
  profile/              # Redirect to own member profile
  stats/                # Charts and statistics
  submit/               # Kill count submission
  api/
    admin/              # Admin API routes (members, invite, deactivate, unlink, promotions)
    cron/               # Daily event generation cron

components/
  Header.tsx            # 60px sticky nav
  Footer.tsx            # Simple footer
  TickerBar.tsx         # Red marquee ticker
  SkeletonCard.tsx      # Skeleton loaders
  LeaderboardTable.tsx  # Real-time leaderboard with flash animation
  CompanyCard.tsx       # Company stats row
  EventList.tsx         # Event list items
  AnnouncementCard.tsx  # Announcement display
  MemberCombobox.tsx    # Searchable member selector
  QuickPromoteModal.tsx # Admin promote dialog
  QuickTransferModal.tsx # Admin transfer dialog
  EventRequestModal.tsx # Member event request dialog
  ExportButtons.tsx     # SheetJS export buttons
  ui/                   # shadcn/ui components

lib/
  supabase/             # Supabase clients (browser, server, middleware, service)
  types/database.ts     # All TypeScript types
  utils/
    cn.ts               # Tailwind class merger
    nameUtils.ts        # composeName() — single source of truth for name rendering
    weekUtils.ts        # Week boundary helpers
    exportUtils.ts      # SheetJS CSV/XLSX export functions

supabase/
  migrations/001_initial_schema.sql   # Full DB schema + RLS
  seed.sql                            # Sample data
```

---

## Design System

The app uses a brutalist "Field Report" aesthetic:

- **No border-radius anywhere** — forced via `border-radius: 0 !important` in globals.css
- **No box shadows**
- **Fonts:** Bebas Neue (headings), DM Mono (labels/meta), DM Sans (body)
- **Colors:** All defined as CSS custom properties — never hardcoded hex in components

Key CSS variables:

```css
--color-black:   #0A0A0A   /* page background */
--color-white:   #F5F5F0   /* primary text */
--color-red:     #D41427   /* primary accent */
--color-navy:    #0A2060   /* EU badge, hero band */
--color-mid:     #1A1A1A   /* card backgrounds */
--color-dim:     #2A2A2A   /* borders, dividers */
--color-fade:    #888888   /* muted text */
--color-fader:   #444444   /* very muted text */
```

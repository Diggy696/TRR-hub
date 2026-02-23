# TRR Regiment Hub — First-Time Setup & Admin Guide

This document covers everything needed to go from a fresh install to a fully running regiment hub, plus a guide for admins managing the site day-to-day.

---

## Part 1 — First-Time Technical Setup

This section is for whoever is setting up the server (requires GitHub, Supabase, Discord access).

### Step 1 — Prerequisites

- Node.js installed (https://nodejs.org — download LTS)
- A Supabase project created (https://supabase.com)
- A Discord application with a Bot created (https://discord.com/developers/applications)
- The repository cloned from GitHub

### Step 2 — Install & Configure

```powershell
cd C:\path\to\TRRwebsite
npm install
```

Copy `.env.local.example` to `.env.local` and fill in all 7 values:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → Legacy anon key (starts with `eyJ...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → Legacy service_role key (starts with `eyJ...`) |
| `DISCORD_GUILD_ID` | Right-click your Discord server → Copy Server ID (requires Developer Mode: User Settings → Advanced) |
| `DISCORD_BOT_TOKEN` | Discord Developer Portal → Your App → Bot → Token |
| `CRON_SECRET` | Any random string you make up |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` for local dev; your Vercel URL in production |

### Step 3 — Run the Database Migration

In Supabase → SQL Editor, paste and run the full contents of:
```
supabase/migrations/001_initial_schema.sql
```
This creates all tables, triggers, and security policies.

### Step 4 — Enable Realtime

In Supabase → SQL Editor, run:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE kill_entries;
```

### Step 5 — Configure Discord OAuth

In your Discord application (discord.com/developers/applications):
- **OAuth2 → General → Redirects** → Add:
  ```
  https://<your-project-ref>.supabase.co/auth/v1/callback
  ```

In Supabase → Authentication → Providers → Discord:
- Enter your Discord Client ID and Client Secret
- Enable the provider

In Supabase → Authentication → URL Configuration → Redirect URLs, add:
```
http://localhost:3000/auth/callback
```

### Step 6 — Start the Dev Server

```powershell
npm run dev
```

Open http://localhost:3000 — the home page should load.

### Step 7 — Grant the First Admin

Sign in with Discord on the site and link your account. Then in Supabase SQL Editor:
```sql
UPDATE members SET is_admin = true WHERE display_name = 'YourDisplayName';
```
Sign out and back in — the **Admin** tab appears in the nav.

---

## Part 2 — Loading Your Roster

You have two options. Use SQL if you have a large roster; use the Admin panel for smaller changes ongoing.

### Option A — SQL (bulk, fastest for initial load)

Run this in Supabase SQL Editor. You'll need your rank and company IDs first:
```sql
SELECT id, name FROM ranks ORDER BY order_index;
SELECT id, name FROM companies;
```

Then insert members:
```sql
INSERT INTO members (display_name, rank_id, company_id, join_date, is_active)
VALUES
  ('Hazen',   '<rank-id>', '<company-id>', '2024-01-15', true),
  ('Smith',   '<rank-id>', '<company-id>', '2024-02-01', true),
  ('Jones',   '<rank-id>', '<company-id>', '2024-03-10', true);
```

To clear out seed placeholder data first (only if no real accounts are linked yet):
```sql
DELETE FROM kill_entries;
DELETE FROM members;
```

### Option B — Admin Panel (one at a time)

Admin → Members tab → **Add Member** button. Fill in name, rank, company, join date.

---

## Part 3 — Testing Checklist

Work through these after the roster is loaded:

- [ ] Home page shows leaderboard, events, announcements
- [ ] Sign in with Discord works and lands on `/link-account`
- [ ] Can link your account to a member name
- [ ] Admin tab visible after `is_admin = true` is set
- [ ] Admin → Members shows full roster
- [ ] Admin → Events → create a test event
- [ ] Submit page → submit kills for the test event
- [ ] Home page leaderboard updates in real time after submitting
- [ ] Admin → Kill Entries shows the submitted entry
- [ ] Admin → Promotions → log a test promotion, verify member profile shows updated rank
- [ ] /leaderboard page loads with filter controls
- [ ] /stats page shows charts
- [ ] /members page shows roster cards
- [ ] Admin → Weekly Report → generate report text, copy works

---

## Part 4 — Admin Guide (Day-to-Day)

This section is for regiment admins who manage the site. No technical knowledge required — everything is done through the Admin panel at `/admin`.

### Setting Up Your Own Account

1. Go to the site and click **Sign In**
2. Click **Continue with Discord** — you must be in the regiment's Discord server
3. On the next screen, search for your name and click **Confirm**
4. You're now linked. If you've been granted admin, the **Admin** tab appears in the nav

### Adding a New Member

Admin → **Members** tab → click **Add Member**

Fill in:
- **Display Name** — their in-game name (no rank prefix — the system adds that automatically)
- **Rank** — their current rank
- **Company** — their assigned company
- **Join Date** — date they joined the regiment

They won't have a login yet. To give them access:
- **Discord login**: they sign in with Discord themselves and claim their name on `/link-account`
- **Email invite**: click **Send Invite** next to their name — they receive an email magic link

### Editing a Member

Admin → Members → click the **Edit (✎)** icon on their row.

You can change their display name, rank, company, join date, and active status. You can also toggle admin access here (note: you cannot remove your own admin).

### Promoting a Member

Admin → **Promotions** tab → fill in the log form:
- Select the member
- Their current rank auto-fills as "From Rank"
- Select the new rank as "To Rank"
- Set change type (Promotion / Demotion / Reset)
- Set the date and who authorised it
- Add notes if needed

Click **Log Promotion**. The member's rank updates immediately everywhere on the site and the promotion is permanently recorded on their profile page.

### Deactivating a Member (they left the regiment)

Admin → Members → Edit → toggle **Active** off → Save.

Their profile remains visible but shows a "Former Member" badge. They can no longer log in. Their kill history is preserved for records.

### Creating an Event

Admin → **Events** tab → **Manual Events** section → fill in the create form:
- Name (e.g. "Wednesday Linebattle")
- Date
- Region (NA / EU)
- Type (Linebattle / Groupfight / Practice / Other)

For events that happen on the same day every week, create a **Recurring Template** instead — the cron job will auto-generate events from it daily.

### Entering Kills

**Members entering their own kills:**
- Go to `/submit`
- Select the event, confirm their name, enter kill count, submit
- Members can only submit for events in the last 14 days

**Admins entering kills on behalf of someone:**
- `/submit` → the member dropdown becomes searchable (admins can select any member)
- OR Admin → **Kill Entries** tab → Add Entry

**Editing an existing kill entry:**
- Admin → Kill Entries → select the event → click Edit on the row
- Every edit is logged in the Audit Log

### Running a Weekly Report

Admin → **Weekly Report** tab:
1. Select the week using the date picker
2. Stats and company breakdown auto-generate
3. Click **Generate Report Text** — produces a plain-text summary in regiment format
4. Click **Copy to Clipboard** — paste directly into Discord

### Exporting Data

Admin → **Exports** tab:
- **Event CSV** — all kill entries for a single event
- **Weekly XLSX** — two-sheet Excel file (summary + full detail) for a selected week
- **Full History CSV** — every kill entry ever recorded

All exports are generated in your browser — nothing is sent anywhere.

### Viewing the Audit Log

Admin → **Audit Log** tab shows every admin action ever taken: who did what, when, and what changed. Useful for accountability. Cannot be edited or deleted.

---

## Part 5 — Hosting on Vercel

When you're ready to go live (not just local):

### Step 1 — Push to GitHub

Make sure your code is pushed to a GitHub repository (private is fine).

### Step 2 — Connect to Vercel

1. Go to https://vercel.com and sign in with GitHub
2. Click **Add New Project** → import your TRRwebsite repository
3. Vercel auto-detects Next.js — no build settings to change
4. Before deploying, add all 7 environment variables from your `.env.local` under **Settings → Environment Variables**
5. Change `NEXT_PUBLIC_SITE_URL` to your Vercel URL (e.g. `https://trr-hub.vercel.app`)
6. Click **Deploy**

### Step 3 — Update Redirect URLs

After you have your Vercel URL:

**In Supabase** → Authentication → URL Configuration → add:
```
https://your-vercel-url.vercel.app/auth/callback
```

**In Discord Developer Portal** → OAuth2 → Redirects → add:
```
https://nkpwhtcrdxgbpgiuqlzz.supabase.co/auth/v1/callback
```
(This was already added for local dev — Supabase's callback URL doesn't change between environments.)

### Step 4 — Verify Cron

The `vercel.json` file already configures a daily cron job at 06:00 UTC that auto-generates events from recurring templates. It uses your `CRON_SECRET` automatically. No extra setup needed.

---

## Part 6 — Supabase Access for Other Admins

### For non-technical admins

They do **not** need Supabase access. Everything they need is in the site's Admin panel (`/admin`). Grant them admin access in the app:

```sql
UPDATE members SET is_admin = true WHERE display_name = 'TheirName';
```

### For technical co-admins (developers, etc.)

You can invite people to your Supabase project:

Supabase → Settings → Team → **Invite** → enter their email

Roles:
- **Owner** — full access including billing
- **Admin** — full database and auth access
- **Developer** — can run SQL, view tables, manage functions
- **Read-only** — can view data but not change anything

Recommendation: only give Supabase access to people who need to modify the database schema or debug technical issues. For everyone else, use the app's built-in admin system — it's safer, has an audit trail, and can't accidentally break the database.

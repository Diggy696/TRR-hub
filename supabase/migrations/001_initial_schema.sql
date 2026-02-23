-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── companies ───────────────────────────────────────────────────────────────
create table companies (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

-- ── ranks ───────────────────────────────────────────────────────────────────
create table ranks (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  order_index int  not null default 0,
  created_at  timestamptz not null default now()
);

-- ── members ─────────────────────────────────────────────────────────────────
create table members (
  id               uuid primary key default uuid_generate_v4(),
  display_name     text not null,
  rank_id          uuid references ranks(id),
  company_id       uuid references companies(id),
  join_date        date not null default current_date,
  left_date        date,
  is_active        boolean not null default true,
  is_admin         boolean not null default false,
  auth_user_id     uuid unique,
  discord_username text,
  auth_method      text check (auth_method in ('discord', 'email')),
  invite_sent_at   timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ── recurring_event_templates ────────────────────────────────────────────────
create table recurring_event_templates (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  event_type   text not null check (event_type in ('Linebattle','Groupfight','Siege','Skirmish','Training','Other')),
  region       text not null check (region in ('EU','NA','Both')),
  day_of_week  int  not null check (day_of_week between 0 and 6), -- 0=Sun
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ── events ───────────────────────────────────────────────────────────────────
create table events (
  id                     uuid primary key default uuid_generate_v4(),
  name                   text not null,
  event_date             date not null,
  event_type             text not null check (event_type in ('Linebattle','Groupfight','Siege','Skirmish','Training','Other')),
  region                 text not null check (region in ('EU','NA','Both')),
  week_start             date,
  is_recurring_generated boolean not null default false,
  template_id            uuid references recurring_event_templates(id),
  created_at             timestamptz not null default now()
);

-- ── kill_entries ─────────────────────────────────────────────────────────────
create table kill_entries (
  id           uuid primary key default uuid_generate_v4(),
  member_id    uuid not null references members(id),
  event_id     uuid not null references events(id),
  kills        int  not null default 0 check (kills >= 0 and kills <= 99),
  submitted_by uuid references members(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique(member_id, event_id)
);

-- ── promotions ────────────────────────────────────────────────────────────────
create table promotions (
  id             uuid primary key default uuid_generate_v4(),
  member_id      uuid not null references members(id),
  from_rank_id   uuid references ranks(id),
  to_rank_id     uuid references ranks(id),
  change_type    text not null check (change_type in ('promotion','demotion','lateral','initial')),
  promoted_by    uuid references members(id),
  promotion_date date not null default current_date,
  notes          text,
  created_at     timestamptz not null default now()
);

-- ── announcements ────────────────────────────────────────────────────────────
create table announcements (
  id         uuid primary key default uuid_generate_v4(),
  title      text not null,
  body       text not null,
  is_pinned  boolean not null default false,
  created_by uuid references members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── event_requests ───────────────────────────────────────────────────────────
create table event_requests (
  id          uuid primary key default uuid_generate_v4(),
  member_id   uuid not null references members(id),
  description text not null,
  is_resolved boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ── audit_log ────────────────────────────────────────────────────────────────
create table audit_log (
  id               uuid primary key default uuid_generate_v4(),
  admin_id         uuid references members(id),
  admin_name       text not null,
  action           text not null,
  target_table     text not null,
  target_record_id uuid,
  old_values       jsonb,
  new_values       jsonb,
  note             text,
  created_at       timestamptz not null default now()
);

-- ── Triggers ─────────────────────────────────────────────────────────────────

create or replace function trg_fn_kill_entries_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_kill_entries_updated_at
  before update on kill_entries
  for each row execute procedure trg_fn_kill_entries_updated_at();

create or replace function trg_fn_members_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_members_updated_at
  before update on members
  for each row execute procedure trg_fn_members_updated_at();

create or replace function trg_fn_events_week_start()
returns trigger language plpgsql as $$
begin
  -- ISO week: Monday start (date_trunc('week') returns Monday in PostgreSQL)
  new.week_start := date_trunc('week', new.event_date)::date;
  return new;
end;
$$;

create trigger trg_events_week_start
  before insert or update on events
  for each row execute procedure trg_fn_events_week_start();

-- ── Row Level Security ────────────────────────────────────────────────────────

alter table companies                enable row level security;
alter table ranks                    enable row level security;
alter table members                  enable row level security;
alter table events                   enable row level security;
alter table kill_entries             enable row level security;
alter table promotions               enable row level security;
alter table announcements            enable row level security;
alter table event_requests           enable row level security;
alter table audit_log                enable row level security;
alter table recurring_event_templates enable row level security;

-- Helper: is caller an admin?
create or replace function is_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from members
    where auth_user_id = auth.uid()
      and is_admin = true
  );
$$;

-- Helper: linked member id for current user
create or replace function my_member_id()
returns uuid language sql security definer as $$
  select id from members where auth_user_id = auth.uid() limit 1;
$$;

-- companies: public read, admin write
create policy "companies_select"    on companies for select using (true);
create policy "companies_admin_all" on companies for all    using (is_admin());

-- ranks: public read, admin write
create policy "ranks_select"    on ranks for select using (true);
create policy "ranks_admin_all" on ranks for all    using (is_admin());

-- members: public read active only, admin full access
create policy "members_select_active" on members for select using (is_active = true);
create policy "members_admin_all"     on members for all    using (is_admin());

-- events: public read, admin write
create policy "events_select"    on events for select using (true);
create policy "events_admin_all" on events for all    using (is_admin());

-- kill_entries: public read, member insert own, member update own (5 min window), admin all
create policy "kill_entries_select"      on kill_entries for select using (true);
create policy "kill_entries_insert_own"  on kill_entries for insert
  with check (member_id = my_member_id());
create policy "kill_entries_update_own"  on kill_entries for update
  using (
    member_id = my_member_id()
    and (now() - created_at) < interval '5 minutes'
  );
create policy "kill_entries_admin_all"   on kill_entries for all using (is_admin());

-- promotions: members can see own, admin all
create policy "promotions_select_own" on promotions for select
  using (member_id = my_member_id() or is_admin());
create policy "promotions_admin_all"  on promotions for all using (is_admin());

-- announcements: public read, admin write
create policy "announcements_select"    on announcements for select using (true);
create policy "announcements_admin_all" on announcements for all    using (is_admin());

-- event_requests: member can insert + read own, admin all
create policy "event_requests_insert_own" on event_requests for insert
  with check (member_id = my_member_id());
create policy "event_requests_select_own" on event_requests for select
  using (member_id = my_member_id() or is_admin());
create policy "event_requests_admin_all"  on event_requests for all using (is_admin());

-- audit_log: insert only for authenticated, admin can read
create policy "audit_log_insert"       on audit_log for insert
  with check (auth.uid() is not null);
create policy "audit_log_admin_select" on audit_log for select using (is_admin());

-- recurring_event_templates: public read, admin write
create policy "templates_select"    on recurring_event_templates for select using (true);
create policy "templates_admin_all" on recurring_event_templates for all    using (is_admin());

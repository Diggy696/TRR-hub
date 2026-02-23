-- Seed data for Royal Rangers Regiment Hub
-- Run AFTER 001_initial_schema.sql

-- Companies
insert into companies (id, name, description) values
  ('11111111-1111-1111-1111-111111111111', 'Infantry',  'The backbone of the regiment — line infantry and musket drill specialists.'),
  ('22222222-2222-2222-2222-222222222222', 'Guards',    'Elite heavy infantry assigned to regiment protection and honour guard duties.'),
  ('33333333-3333-3333-3333-333333333333', 'Artillery', 'Cannon crews and fire support specialists.'),
  ('44444444-4444-4444-4444-444444444444', 'Cavalry',   'Mounted sabre units used for flanking and pursuit.');

-- Ranks (order_index: higher = more senior)
insert into ranks (id, name, order_index) values
  ('a1000000-0000-0000-0000-000000000001', 'Private',           1),
  ('a1000000-0000-0000-0000-000000000002', 'Kingsman',          2),
  ('a1000000-0000-0000-0000-000000000003', 'Lance Corporal',    3),
  ('a1000000-0000-0000-0000-000000000004', 'Corporal',          4),
  ('a1000000-0000-0000-0000-000000000005', 'Sergeant',          5),
  ('a1000000-0000-0000-0000-000000000006', 'Staff Sergeant',    6),
  ('a1000000-0000-0000-0000-000000000007', 'Warrant Officer',   7),
  ('a1000000-0000-0000-0000-000000000008', 'Ensign',            8),
  ('a1000000-0000-0000-0000-000000000009', 'Lieutenant',        9),
  ('a1000000-0000-0000-0000-000000000010', 'Captain',          10),
  ('a1000000-0000-0000-0000-000000000011', 'Major',            11),
  ('a1000000-0000-0000-0000-000000000012', 'Lieutenant Colonel',12),
  ('a1000000-0000-0000-0000-000000000013', 'Colonel',          13),
  ('a1000000-0000-0000-0000-000000000014', 'Brigadier',        14),
  ('a1000000-0000-0000-0000-000000000015', 'General',          15);

-- Members (no auth_user_id — link accounts via /link-account)
insert into members (id, display_name, rank_id, company_id, join_date, is_active, is_admin) values
  ('b1000000-0000-0000-0000-000000000001', 'Hazen',  'a1000000-0000-0000-0000-000000000013', '11111111-1111-1111-1111-111111111111', '2024-01-01', true, true),
  ('b1000000-0000-0000-0000-000000000002', 'Marcus', 'a1000000-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', '2024-02-15', true, false),
  ('b1000000-0000-0000-0000-000000000003', 'Briggs', 'a1000000-0000-0000-0000-000000000004', '33333333-3333-3333-3333-333333333333', '2024-03-10', true, false),
  ('b1000000-0000-0000-0000-000000000004', 'Farrow', 'a1000000-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444', '2024-06-01', true, false),
  ('b1000000-0000-0000-0000-000000000005', 'Weston', 'a1000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2025-01-20', true, false);

-- Recurring templates (day_of_week: 0=Sun, 2=Tue, 3=Wed, 5=Fri)
insert into recurring_event_templates (id, name, event_type, region, day_of_week, is_active) values
  ('c1000000-0000-0000-0000-000000000001', 'Tuesday EU Linebattle',   'Linebattle', 'EU', 2, true),
  ('c1000000-0000-0000-0000-000000000002', 'Wednesday NA Linebattle', 'Linebattle', 'NA', 3, true),
  ('c1000000-0000-0000-0000-000000000003', 'Friday NA Groupfight',    'Groupfight', 'NA', 5, true);

-- Events (recent dates — week_start auto-set by trigger)
insert into events (id, name, event_date, event_type, region, is_recurring_generated, template_id) values
  ('d1000000-0000-0000-0000-000000000001', 'Tuesday EU Linebattle',   '2026-02-17', 'Linebattle', 'EU', true, 'c1000000-0000-0000-0000-000000000001'),
  ('d1000000-0000-0000-0000-000000000002', 'Wednesday NA Linebattle', '2026-02-18', 'Linebattle', 'NA', true, 'c1000000-0000-0000-0000-000000000002'),
  ('d1000000-0000-0000-0000-000000000003', 'Friday NA Groupfight',    '2026-02-20', 'Groupfight', 'NA', true, 'c1000000-0000-0000-0000-000000000003');

-- Kill entries
insert into kill_entries (member_id, event_id, kills, submitted_by) values
  ('b1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 22, 'b1000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001', 18, 'b1000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001', 14, 'b1000000-0000-0000-0000-000000000003'),
  ('b1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002', 31, 'b1000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000002', 25, 'b1000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000002',  9, 'b1000000-0000-0000-0000-000000000004'),
  ('b1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000002',  5, 'b1000000-0000-0000-0000-000000000005'),
  ('b1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000003', 45, 'b1000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000003', 38, 'b1000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000003', 21, 'b1000000-0000-0000-0000-000000000003'),
  ('b1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000003', 12, 'b1000000-0000-0000-0000-000000000004'),
  ('b1000000-0000-0000-0000-000000000005', 'd1000000-0000-0000-0000-000000000003',  8, 'b1000000-0000-0000-0000-000000000005');

-- Initial rank records
insert into promotions (member_id, from_rank_id, to_rank_id, change_type, promoted_by, promotion_date) values
  ('b1000000-0000-0000-0000-000000000001', null, 'a1000000-0000-0000-0000-000000000013', 'initial', null, '2024-01-01'),
  ('b1000000-0000-0000-0000-000000000002', null, 'a1000000-0000-0000-0000-000000000005', 'initial', null, '2024-02-15'),
  ('b1000000-0000-0000-0000-000000000003', null, 'a1000000-0000-0000-0000-000000000004', 'initial', null, '2024-03-10'),
  ('b1000000-0000-0000-0000-000000000004', null, 'a1000000-0000-0000-0000-000000000002', 'initial', null, '2024-06-01'),
  ('b1000000-0000-0000-0000-000000000005', null, 'a1000000-0000-0000-0000-000000000001', 'initial', null, '2025-01-20');

-- Announcements
insert into announcements (title, body, is_pinned, created_by) values
  (
    'Regiment Standing Orders',
    'All members are expected to attend at least one event per week. Ensure your kill counts are submitted within 5 minutes of event end. Contact an officer if you need to miss an event. Honour the regiment at all times.',
    true,
    'b1000000-0000-0000-0000-000000000001'
  ),
  (
    'February Campaign Update',
    'Strong performance this week across all companies. Infantry led kills with 75 total, Artillery showed improved accuracy. Guards and Cavalry are encouraged to increase attendance. Weekly report forthcoming.',
    false,
    'b1000000-0000-0000-0000-000000000001'
  );

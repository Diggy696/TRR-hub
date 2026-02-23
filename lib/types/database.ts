// ============================================================
// Royal Rangers Regiment Hub — Database Types
// These types exactly match the Supabase schema.
// No `any` — TypeScript strict mode throughout.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ── Row types (SELECT results) ────────────────────────────

export interface Company {
  id:          string
  name:        string
  description: string | null
  created_at:  string
}

export interface Rank {
  id:          string
  name:        string
  order_index: number
  created_at:  string
}

export interface Member {
  id:               string
  display_name:     string
  auth_user_id:     string | null
  rank_id:          string | null
  company_id:       string | null
  is_active:        boolean
  is_admin:         boolean
  join_date:        string | null
  left_date:        string | null
  discord_username: string | null
  auth_method:      'discord' | 'email' | null
  invite_sent_at:   string | null
  created_at:       string
}

export interface MemberWithRelations extends Member {
  rank:    Rank | null
  company: Company | null
}

export interface RecurringEventTemplate {
  id:          string
  name:        string
  region:      'NA' | 'EU'
  event_type:  EventType
  day_of_week: number
  is_active:   boolean
  notes:       string | null
  created_at:  string
}

export interface Event {
  id:                     string
  name:                   string
  event_date:             string
  region:                 'NA' | 'EU'
  event_type:             EventType
  week_start:             string
  is_recurring_generated: boolean
  template_id:            string | null
  notes:                  string | null
  created_at:             string
}

export interface KillEntry {
  id:                     string
  member_id:              string
  event_id:               string
  kills:                  number
  submitted_by_member_id: string | null
  created_at:             string
  updated_at:             string
}

export interface KillEntryWithRelations extends KillEntry {
  member:            MemberWithRelations | null
  event:             Event | null
  submitted_by:      Member | null
}

export interface Promotion {
  id:             string
  member_id:      string
  from_rank_id:   string | null
  to_rank_id:     string
  change_type:    ChangeType
  promoted_by:    string | null
  promotion_date: string | null
  notes:          string | null
  created_at:     string
}

export interface PromotionWithRelations extends Promotion {
  member:    Member | null
  from_rank: Rank | null
  to_rank:   Rank | null
}

export interface Announcement {
  id:                  string
  title:               string
  body:                string
  posted_by_member_id: string | null
  is_pinned:           boolean
  created_at:          string
}

export interface EventRequest {
  id:                     string
  requested_by_member_id: string | null
  description:            string
  is_resolved:            boolean
  resolved_event_id:      string | null
  created_at:             string
}

export interface EventRequestWithRelations extends EventRequest {
  requested_by: Member | null
  resolved_event: Event | null
}

export interface AuditLog {
  id:                     string
  performed_by_member_id: string | null
  action:                 AuditAction
  target_table:           string
  target_record_id:       string | null
  old_value:              Json | null
  new_value:              Json | null
  note:                   string | null
  created_at:             string
}

export interface AuditLogWithRelations extends AuditLog {
  performed_by: Member | null
}

// ── Insert types ──────────────────────────────────────────

export interface InsertMember {
  display_name:     string
  auth_user_id?:    string | null
  rank_id?:         string | null
  company_id?:      string | null
  is_active?:       boolean
  is_admin?:        boolean
  join_date?:       string | null
  left_date?:       string | null
  discord_username?: string | null
  auth_method?:     'discord' | 'email' | null
  invite_sent_at?:  string | null
}

export interface InsertEvent {
  name:                     string
  event_date:               string
  region:                   'NA' | 'EU'
  event_type:               EventType
  is_recurring_generated?:  boolean
  template_id?:             string | null
  notes?:                   string | null
}

export interface InsertKillEntry {
  member_id:              string
  event_id:               string
  kills:                  number
  submitted_by_member_id?: string | null
}

export interface InsertPromotion {
  member_id:      string
  from_rank_id?:  string | null
  to_rank_id:     string
  change_type:    ChangeType
  promoted_by?:   string | null
  promotion_date?: string | null
  notes?:         string | null
}

export interface InsertAnnouncement {
  title:                string
  body:                 string
  posted_by_member_id?: string | null
  is_pinned?:           boolean
}

export interface InsertEventRequest {
  requested_by_member_id?: string | null
  description:              string
}

export interface InsertAuditLog {
  performed_by_member_id?: string | null
  action:                   AuditAction
  target_table:             string
  target_record_id?:        string | null
  old_value?:               Json | null
  new_value?:               Json | null
  note?:                    string | null
}

// ── Enum-like types ───────────────────────────────────────

export type EventType = 'Linebattle' | 'Groupfight' | 'Practice' | 'Other'
export type Region    = 'NA' | 'EU'
export type ChangeType = 'promotion' | 'demotion' | 'reset'
export type AuthMethod = 'discord' | 'email'

export type AuditAction =
  | 'UPDATE_KILL_ENTRY'
  | 'ADD_KILL_ENTRY'
  | 'QUICK_PROMOTE'
  | 'QUICK_TRANSFER'
  | 'RANK_RESET'
  | 'REACTIVATE_MEMBER'
  | 'DEACTIVATE_MEMBER'
  | 'GRANT_ADMIN'
  | 'REVOKE_ADMIN'
  | 'ADD_MEMBER'
  | 'EDIT_MEMBER'
  | 'CREATE_EVENT'
  | 'EDIT_EVENT'
  | 'DELETE_EVENT'
  | 'RESOLVE_EVENT_REQUEST'
  | 'DISMISS_EVENT_REQUEST'
  | 'CREATE_TEMPLATE'
  | 'EDIT_TEMPLATE'
  | 'TOGGLE_TEMPLATE'
  | 'ADD_ANNOUNCEMENT'
  | 'EDIT_ANNOUNCEMENT'
  | 'DELETE_ANNOUNCEMENT'
  | 'LOG_PROMOTION'
  | 'UNLINK_ACCOUNT'
  | 'SEND_INVITE'
  | 'RESEND_INVITE'

// ── Supabase Database type map ────────────────────────────

export interface Database {
  public: {
    Tables: {
      companies: {
        Row:    Company
        Insert: Omit<Company, 'id' | 'created_at'>
        Update: Partial<Omit<Company, 'id' | 'created_at'>>
      }
      ranks: {
        Row:    Rank
        Insert: Omit<Rank, 'id' | 'created_at'>
        Update: Partial<Omit<Rank, 'id' | 'created_at'>>
      }
      members: {
        Row:    Member
        Insert: InsertMember
        Update: Partial<InsertMember>
      }
      recurring_event_templates: {
        Row:    RecurringEventTemplate
        Insert: Omit<RecurringEventTemplate, 'id' | 'created_at'>
        Update: Partial<Omit<RecurringEventTemplate, 'id' | 'created_at'>>
      }
      events: {
        Row:    Event
        Insert: InsertEvent
        Update: Partial<InsertEvent>
      }
      kill_entries: {
        Row:    KillEntry
        Insert: InsertKillEntry
        Update: Partial<InsertKillEntry>
      }
      promotions: {
        Row:    Promotion
        Insert: InsertPromotion
        Update: Partial<InsertPromotion>
      }
      announcements: {
        Row:    Announcement
        Insert: InsertAnnouncement
        Update: Partial<InsertAnnouncement>
      }
      event_requests: {
        Row:    EventRequest
        Insert: InsertEventRequest
        Update: Partial<InsertEventRequest>
      }
      audit_log: {
        Row:    AuditLog
        Insert: InsertAuditLog
        Update: never
      }
    }
    Views:   Record<string, never>
    Functions: Record<string, never>
    Enums:   Record<string, never>
  }
}

// ── Utility / computed types ──────────────────────────────

export interface LeaderboardEntry {
  member_id:       string
  display_name:    string
  rank_name:       string | null
  company_name:    string | null
  company_id:      string | null
  total_kills:     number
  events_attended: number
  kills_per_event: number
  position:        number
}

export interface CompanyStats {
  company_id:   string
  company_name: string
  total_kills:  number
  member_count: number
  avg_kills_per_event: number
}

export interface WeeklyStats {
  week_start:       string
  total_kills:      number
  events_held:      number
  unique_attendees: number
  top_killer_name:  string | null
  top_killer_kills: number | null
}

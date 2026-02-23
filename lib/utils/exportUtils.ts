'use client'

import * as XLSX from 'xlsx'
import { composeName } from './nameUtils'
import type { KillEntryWithRelations, Event, CompanyStats, LeaderboardEntry } from '@/lib/types/database'

function saveWorkbook(wb: XLSX.WorkBook, filename: string): void {
  XLSX.writeFile(wb, filename)
}

/**
 * Export a single event's kill entries as a CSV file.
 */
export function exportEventCSV(
  entries: KillEntryWithRelations[],
  event: Event
): void {
  const rows = entries.map((e) => ({
    Member:  composeName(e.member?.rank?.name ?? null, e.member?.display_name ?? ''),
    Company: e.member?.company?.name ?? '',
    Kills:   e.kills,
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Kills')

  const safeName = event.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
  saveWorkbook(wb, `${safeName}-${event.event_date}.csv`)
}

/**
 * Export a weekly report as an XLSX file with two sheets.
 */
export function exportWeeklyXLSX(
  weekStart: string,
  companyStats: CompanyStats[],
  members: LeaderboardEntry[],
  regimentTotals: { total_kills: number; events_held: number; attendees: number }
): void {
  // Sheet 1: Summary
  const summaryRows = [
    { Metric: 'Week Of',           Value: weekStart },
    { Metric: 'Total Kills',       Value: regimentTotals.total_kills },
    { Metric: 'Events Held',       Value: regimentTotals.events_held },
    { Metric: 'Members Attended',  Value: regimentTotals.attendees },
    {},
    { Metric: 'Company',           Value: 'Kills | Members | Avg K/Ev' },
    ...companyStats.map((c) => ({
      Metric: c.company_name,
      Value:  `${c.total_kills} | ${c.member_count} | ${c.avg_kills_per_event.toFixed(1)}`,
    })),
  ]

  const ws1 = XLSX.utils.json_to_sheet(summaryRows)

  // Sheet 2: Detail
  const detailRows = members.map((m) => ({
    Member:          composeName(m.rank_name, m.display_name),
    Company:         m.company_name ?? '',
    'Total Kills':   m.total_kills,
    'Events Attended': m.events_attended,
    'Kills/Event':   m.kills_per_event.toFixed(1),
  }))

  const ws2 = XLSX.utils.json_to_sheet(detailRows)

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws1, 'Summary')
  XLSX.utils.book_append_sheet(wb, ws2, 'Detail')

  saveWorkbook(wb, `weekly-report-${weekStart}.xlsx`)
}

/**
 * Export full history as a CSV file.
 */
export function exportFullHistoryCSV(entries: KillEntryWithRelations[]): void {
  const rows = entries.map((e) => ({
    member_name: composeName(e.member?.rank?.name ?? null, e.member?.display_name ?? ''),
    company:     e.member?.company?.name ?? '',
    rank:        e.member?.rank?.name ?? '',
    event_name:  e.event?.name ?? '',
    event_date:  e.event?.event_date ?? '',
    region:      e.event?.region ?? '',
    event_type:  e.event?.event_type ?? '',
    kills:       e.kills,
    submitted_at: e.created_at,
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'History')

  saveWorkbook(wb, 'royal-rangers-full-history.csv')
}

/**
 * Export audit log entries as a CSV.
 */
export function exportAuditLogCSV(
  entries: Array<{
    created_at: string
    admin_name: string
    action: string
    target_table: string
    target_record_id: string | null
    note: string | null
  }>,
  dateRange: { from: string; to: string }
): void {
  const rows = entries.map((e) => ({
    Timestamp:   e.created_at,
    Admin:       e.admin_name,
    Action:      e.action,
    Table:       e.target_table,
    Record:      e.target_record_id ?? '',
    Note:        e.note ?? '',
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Audit Log')

  saveWorkbook(wb, `audit-log-${dateRange.from}-to-${dateRange.to}.csv`)
}

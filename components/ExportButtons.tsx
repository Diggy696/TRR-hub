'use client';

import * as React from 'react';
import * as XLSX from 'xlsx';
import { createBrowserClient } from '@/lib/supabase/client';

interface ExportEvent {
  id: string;
  name: string;
  event_date: string;
}

interface ExportButtonsProps {
  events: ExportEvent[];
  selectedEventId: string | null;
  weekStart: string | null;
}

type LoadingKey = 'event' | 'weekly' | 'full' | null;

const btnStyle = (disabled: boolean, loading: boolean): React.CSSProperties => ({
  padding: '8px 14px',
  background: 'transparent',
  border: `1px solid ${disabled || loading ? 'var(--color-fader)' : 'var(--color-fade)'}`,
  color: disabled || loading ? 'var(--color-fader)' : 'var(--color-fade)',
  fontFamily: 'var(--font-mono)',
  fontSize: '11px',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  cursor: disabled || loading ? 'not-allowed' : 'pointer',
  borderRadius: 0,
  transition: 'border-color 150ms ease, color 150ms ease',
  whiteSpace: 'nowrap',
});

export default function ExportButtons({
  events,
  selectedEventId,
  weekStart,
}: ExportButtonsProps) {
  const [loadingKey, setLoadingKey] = React.useState<LoadingKey>(null);

  // ── Helper: download workbook ────────────────────────────────────────────────
  function downloadFile(wb: XLSX.WorkBook, filename: string, type: 'csv' | 'xlsx') {
    if (type === 'csv') {
      XLSX.writeFile(wb, filename, { bookType: 'csv' });
    } else {
      XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
    }
  }

  // ── Export single event CSV ─────────────────────────────────────────────────
  async function handleExportEvent() {
    if (!selectedEventId || loadingKey) return;
    setLoadingKey('event');

    try {
      const supabase = createBrowserClient();

      const { data: entries, error } = await supabase
        .from('kill_entries')
        .select(`
          id,
          kill_count,
          notes,
          members ( display_name ),
          events ( name, event_date, region, event_type )
        `)
        .eq('event_id', selectedEventId)
        .order('kill_count', { ascending: false });

      if (error) throw new Error(error.message);

      const rows = (entries ?? []).map((e: any) => ({
        Member: e.members?.display_name ?? '',
        Event: e.events?.name ?? '',
        Date: e.events?.event_date ?? '',
        Region: e.events?.region ?? '',
        Type: e.events?.event_type ?? '',
        Kills: e.kill_count,
        Notes: e.notes ?? '',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Event Kills');

      const eventObj = events.find((ev) => ev.id === selectedEventId);
      const filename = `TRR_event_${eventObj?.event_date ?? selectedEventId}.csv`;
      downloadFile(wb, filename, 'csv');
    } catch (err) {
      console.error('Export event error:', err);
      alert('Failed to export event data. See console for details.');
    } finally {
      setLoadingKey(null);
    }
  }

  // ── Export weekly XLSX ──────────────────────────────────────────────────────
  async function handleExportWeekly() {
    if (!weekStart || loadingKey) return;
    setLoadingKey('weekly');

    try {
      const supabase = createBrowserClient();

      // Fetch events in this week
      const { data: weekEvents, error: evErr } = await supabase
        .from('events')
        .select('id, name, event_date, region, event_type')
        .eq('week_start', weekStart)
        .order('event_date', { ascending: true });

      if (evErr) throw new Error(evErr.message);

      const weekEventIds = (weekEvents ?? []).map((ev: any) => ev.id);

      // Fetch all kill entries for those events
      const { data: entries, error: killErr } = await supabase
        .from('kill_entries')
        .select(`
          id,
          event_id,
          kill_count,
          notes,
          members ( display_name, rank:ranks(name), company:companies(name) )
        `)
        .in('event_id', weekEventIds.length > 0 ? weekEventIds : ['none']);

      if (killErr) throw new Error(killErr.message);

      // Build Summary sheet — kills per member across the week
      const memberTotals: Record<string, { member: string; total_kills: number; events: number }> = {};
      for (const entry of entries ?? []) {
        const name: string = (entry as any).members?.display_name ?? 'Unknown';
        if (!memberTotals[name]) memberTotals[name] = { member: name, total_kills: 0, events: 0 };
        memberTotals[name].total_kills += (entry as any).kill_count ?? 0;
        memberTotals[name].events += 1;
      }

      const summaryRows = Object.values(memberTotals)
        .sort((a, b) => b.total_kills - a.total_kills)
        .map((r, i) => ({
          '#': i + 1,
          Member: r.member,
          'Total Kills': r.total_kills,
          'Events Attended': r.events,
          'K/E': r.events > 0 ? (r.total_kills / r.events).toFixed(2) : '0.00',
        }));

      // Build Detail sheet — one row per kill entry
      const detailRows = (entries ?? []).map((e: any) => ({
        Member: e.members?.display_name ?? '',
        Rank: e.members?.rank?.name ?? '',
        Company: e.members?.company?.name ?? '',
        Event: (weekEvents ?? []).find((ev: any) => ev.id === e.event_id)?.name ?? '',
        Date: (weekEvents ?? []).find((ev: any) => ev.id === e.event_id)?.event_date ?? '',
        Region: (weekEvents ?? []).find((ev: any) => ev.id === e.event_id)?.region ?? '',
        Kills: e.kill_count,
        Notes: e.notes ?? '',
      }));

      const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
      const wsDetail = XLSX.utils.json_to_sheet(detailRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
      XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail');

      downloadFile(wb, `TRR_week_${weekStart}.xlsx`, 'xlsx');
    } catch (err) {
      console.error('Export weekly error:', err);
      alert('Failed to export weekly data. See console for details.');
    } finally {
      setLoadingKey(null);
    }
  }

  // ── Export full history CSV ─────────────────────────────────────────────────
  async function handleExportFull() {
    if (loadingKey) return;
    setLoadingKey('full');

    try {
      const supabase = createBrowserClient();

      const { data: entries, error } = await supabase
        .from('kill_entries')
        .select(`
          id,
          kill_count,
          notes,
          members ( display_name, rank:ranks(name), company:companies(name) ),
          events ( name, event_date, region, event_type, week_start )
        `)
        .order('events(event_date)', { ascending: false });

      if (error) throw new Error(error.message);

      const rows = (entries ?? []).map((e: any) => ({
        Member: e.members?.display_name ?? '',
        Rank: e.members?.rank?.name ?? '',
        Company: e.members?.company?.name ?? '',
        Event: e.events?.name ?? '',
        Date: e.events?.event_date ?? '',
        'Week Start': e.events?.week_start ?? '',
        Region: e.events?.region ?? '',
        Type: e.events?.event_type ?? '',
        Kills: e.kill_count,
        Notes: e.notes ?? '',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Full History');

      downloadFile(wb, `TRR_full_history.csv`, 'csv');
    } catch (err) {
      console.error('Export full history error:', err);
      alert('Failed to export full history. See console for details.');
    } finally {
      setLoadingKey(null);
    }
  }

  const isEventDisabled = !selectedEventId;
  const isWeeklyDisabled = !weekStart;

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {/* Export Event CSV */}
      <button
        type="button"
        onClick={handleExportEvent}
        disabled={isEventDisabled || loadingKey !== null}
        style={btnStyle(isEventDisabled, loadingKey === 'event')}
        title={isEventDisabled ? 'Select an event first' : 'Export kill data for the selected event'}
      >
        {loadingKey === 'event' ? '...' : 'Export Event CSV'}
      </button>

      {/* Export Weekly XLSX */}
      <button
        type="button"
        onClick={handleExportWeekly}
        disabled={isWeeklyDisabled || loadingKey !== null}
        style={btnStyle(isWeeklyDisabled, loadingKey === 'weekly')}
        title={isWeeklyDisabled ? 'No week selected' : 'Export full week summary and detail'}
      >
        {loadingKey === 'weekly' ? '...' : 'Export Weekly XLSX'}
      </button>

      {/* Export Full History CSV */}
      <button
        type="button"
        onClick={handleExportFull}
        disabled={loadingKey !== null}
        style={btnStyle(false, loadingKey === 'full')}
        title="Export complete kill history"
      >
        {loadingKey === 'full' ? '...' : 'Export Full History CSV'}
      </button>
    </div>
  );
}

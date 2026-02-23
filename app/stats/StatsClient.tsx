'use client'

import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import type { WeeklyStats, CompanyStats } from '@/lib/types/database'
import Link from 'next/link'

interface StatsClientProps {
  weeklyStats:  WeeklyStats[]
  companyStats: CompanyStats[]
  topKiller:    { name: string; kills: number; member_id: string } | null
  highestRatio: { name: string; ratio: number; member_id: string } | null
  mostEvents:   { name: string; events: number; member_id: string } | null
  allTime:      { total_kills: number; total_events: number; total_members: number; avg_kills_per_event: number }
}

const monoStyle = { fontFamily: '"DM Mono", monospace', fontSize: 11 }

export default function StatsClient({
  weeklyStats,
  companyStats,
  topKiller,
  highestRatio,
  mostEvents,
  allTime,
}: StatsClientProps) {
  const chartData = [...weeklyStats].reverse().map(w => ({
    week:   new Date(w.week_start).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    kills:  w.total_kills,
    events: w.events_held,
  }))

  return (
    <>
      {/* All-time stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px', marginBottom: '40px' }}>
        {[
          { label: 'Total Kills',    value: allTime.total_kills.toLocaleString() },
          { label: 'Total Events',   value: allTime.total_events.toString() },
          { label: 'Active Members', value: allTime.total_members.toString() },
          { label: 'Avg Kills/Event', value: allTime.avg_kills_per_event.toFixed(1) },
        ].map(({ label, value }) => (
          <div key={label} style={{ padding: '16px 20px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--color-fader)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '8px' }}>{label}</div>
            <div style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '36px', color: 'var(--color-white)', lineHeight: 1, letterSpacing: '0.03em' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Top performers */}
      <h2 className="sec-head" style={{ marginBottom: '16px' }}>Top Performers (All Time)</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '40px' }}>
        {[
          { label: 'Top Killer',     data: topKiller,    sub: topKiller    ? `${topKiller.kills} total kills`         : null },
          { label: 'Highest K/E',   data: highestRatio, sub: highestRatio ? `${highestRatio.ratio.toFixed(1)} K/E`   : null },
          { label: 'Most Events',   data: mostEvents,   sub: mostEvents   ? `${mostEvents.events} events attended`   : null },
        ].map(({ label, data, sub }) => (
          <div key={label} style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--color-fader)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '10px' }}>{label}</div>
            {data ? (
              <>
                <Link href={`/members/${data.member_id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '22px', color: 'var(--color-white)', letterSpacing: '0.05em', marginBottom: '4px' }}>
                    {data.name}
                  </div>
                </Link>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-red)' }}>{sub}</div>
              </>
            ) : (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>—</div>
            )}
          </div>
        ))}
      </div>

      {/* Weekly kills trend */}
      <h2 className="sec-head" style={{ marginBottom: '16px' }}>Weekly Kills (Last 8 Weeks)</h2>
      <div style={{ background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '24px', marginBottom: '40px' }}>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dim)" />
            <XAxis dataKey="week" tick={{ ...monoStyle, fill: 'var(--color-fader)' }} tickLine={false} axisLine={{ stroke: 'var(--color-dim)' }} />
            <YAxis tick={{ ...monoStyle, fill: 'var(--color-fader)' }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: 'var(--color-black)', border: '1px solid var(--color-dim)', borderRadius: 0, fontFamily: '"DM Mono", monospace', fontSize: 11 }}
              labelStyle={{ color: 'var(--color-fade)' }}
              itemStyle={{ color: 'var(--color-red)' }}
            />
            <Line type="monotone" dataKey="kills" stroke="var(--color-red)" strokeWidth={2} dot={{ fill: 'var(--color-red)', r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Company comparison */}
      <h2 className="sec-head" style={{ marginBottom: '16px' }}>Company Comparison (All Time)</h2>
      <div style={{ background: 'var(--color-mid)', border: '1px solid var(--color-dim)', padding: '24px', marginBottom: '40px' }}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={companyStats} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dim)" />
            <XAxis dataKey="company_name" tick={{ ...monoStyle, fill: 'var(--color-fader)' }} tickLine={false} axisLine={{ stroke: 'var(--color-dim)' }} />
            <YAxis tick={{ ...monoStyle, fill: 'var(--color-fader)' }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: 'var(--color-black)', border: '1px solid var(--color-dim)', borderRadius: 0, fontFamily: '"DM Mono", monospace', fontSize: 11 }}
              labelStyle={{ color: 'var(--color-fade)' }}
              itemStyle={{ color: 'var(--color-red)' }}
            />
            <Legend wrapperStyle={{ ...monoStyle, color: 'var(--color-fade)' }} />
            <Bar dataKey="total_kills" name="Total Kills" fill="var(--color-red)" maxBarSize={60} />
            <Bar dataKey="member_count" name="Members" fill="var(--color-dim)" maxBarSize={60} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Weekly breakdown table */}
      <h2 className="sec-head" style={{ marginBottom: '16px' }}>Weekly Breakdown</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Week', 'Events', 'Attendees', 'Total Kills', 'Top Killer'].map(col => (
                <th key={col} style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--color-fader)', padding: '10px 12px', textAlign: 'left', background: 'var(--color-mid)', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeklyStats.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '24px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>No data.</td></tr>
            ) : weeklyStats.map(w => (
              <tr key={w.week_start}>
                <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-white)', borderBottom: '1px solid var(--color-dim)', whiteSpace: 'nowrap' }}>
                  {new Date(w.week_start).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-fade)', borderBottom: '1px solid var(--color-dim)' }}>{w.events_held}</td>
                <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-fade)', borderBottom: '1px solid var(--color-dim)' }}>{w.unique_attendees}</td>
                <td style={{ padding: '10px 12px', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '20px', color: 'var(--color-white)', borderBottom: '1px solid var(--color-dim)', letterSpacing: '0.03em' }}>{w.total_kills}</td>
                <td style={{ padding: '10px 12px', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--color-fade)', borderBottom: '1px solid var(--color-dim)' }}>
                  {w.top_killer_name ? `${w.top_killer_name} (${w.top_killer_kills})` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

import { CompanyStats } from '@/lib/types/database';

interface CompanyCardProps {
  stats: CompanyStats;
  rank: number;
  maxKills: number;
}

export default function CompanyCard({ stats, rank, maxKills }: CompanyCardProps) {
  const fillPercent = maxKills > 0 ? Math.min((stats.total_kills / maxKills) * 100, 100) : 0;

  return (
    <div
      style={{
        padding: 16,
        border: '1px solid var(--color-dim)',
        background: 'var(--color-mid)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Rank + Company name */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--color-fader)',
          }}
        >
          #{rank}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '18px',
            color: 'var(--color-white)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            lineHeight: 1,
          }}
        >
          {stats.company_name}
        </span>
      </div>

      {/* Kill count */}
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '40px',
          color: 'var(--color-white)',
          lineHeight: 1,
          letterSpacing: '0.02em',
        }}
      >
        {stats.total_kills.toLocaleString()}
      </div>

      {/* Fill bar */}
      <div
        style={{
          width: '100%',
          height: 3,
          background: 'var(--color-dim)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            width: `${fillPercent}%`,
            background: 'var(--color-red)',
            transition: 'width 600ms ease',
          }}
        />
      </div>

      {/* Sub-stats */}
      <div
        style={{
          display: 'flex',
          gap: 20,
          paddingTop: 2,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '9px',
              color: 'var(--color-fader)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Members
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              color: 'var(--color-fade)',
            }}
          >
            {stats.member_count}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '9px',
              color: 'var(--color-fader)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Avg K/E
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              color: 'var(--color-fade)',
            }}
          >
            {typeof stats.avg_kills_per_event === 'number'
              ? stats.avg_kills_per_event.toFixed(1)
              : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

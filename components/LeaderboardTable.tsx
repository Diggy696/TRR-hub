'use client';

import * as React from 'react';
import { LeaderboardEntry } from '@/lib/types/database';
import { SkeletonLeaderboardRow } from '@/components/SkeletonCard';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  isLoading?: boolean;
  highlightMemberId?: string | null;
}

const MEDAL_COLORS: Record<number, string> = {
  1: '#b8860b',
  2: '#888888',
  3: '#a0522d',
};

function KillCount({
  value,
  memberId,
}: {
  value: number;
  memberId: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const prevValueRef = React.useRef<number>(value);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (prevValueRef.current !== value && prevValueRef.current !== undefined) {
      const el = ref.current;
      if (el) {
        el.style.color = 'var(--color-red)';
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          if (ref.current) ref.current.style.color = 'var(--color-white)';
        }, 600);
      }
    }
    prevValueRef.current = value;
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value]);

  return (
    <span
      ref={ref}
      style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '14px',
        color: 'var(--color-white)',
        transition: 'color 200ms ease',
        display: 'block',
        textAlign: 'right',
        width: 80,
      }}
    >
      {value.toLocaleString()}
    </span>
  );
}

export default function LeaderboardTable({
  entries,
  isLoading = false,
  highlightMemberId = null,
}: LeaderboardTableProps) {
  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {Array.from({ length: 10 }).map((_, i) => (
          <SkeletonLeaderboardRow key={i} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '28px 1fr auto 80px',
          gap: '0 12px',
          padding: '0 12px 8px 12px',
          borderBottom: '1px solid var(--color-dim)',
          marginBottom: 0,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--color-fader)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          #
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--color-fader)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Soldier
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--color-fader)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            textAlign: 'right',
          }}
        >
          K/E
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--color-fader)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            textAlign: 'right',
            width: 80,
          }}
        >
          Kills
        </span>
      </div>

      {/* Rows */}
      {entries.map((entry, index) => {
        const medalColor = MEDAL_COLORS[entry.position] ?? null;
        const isHighlighted = entry.member_id === highlightMemberId;

        return (
          <div
            key={entry.member_id}
            style={{
              display: 'grid',
              gridTemplateColumns: '28px 1fr auto 80px',
              gap: '0 12px',
              alignItems: 'center',
              padding: '10px 12px',
              borderBottom: '1px solid var(--color-dim)',
              borderLeft: medalColor ? `3px solid ${medalColor}` : '3px solid transparent',
              background: isHighlighted ? 'rgba(185, 28, 28, 0.08)' : 'transparent',
              animation: 'fadeR 300ms ease both',
              animationDelay: `${index * 40}ms`,
            }}
          >
            {/* Rank number */}
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: medalColor ?? 'var(--color-fader)',
                fontWeight: medalColor ? 700 : 400,
              }}
            >
              {entry.position}
            </span>

            {/* Name + company */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '13px',
                  color: isHighlighted ? 'var(--color-white)' : 'var(--color-white)',
                  fontWeight: isHighlighted ? 600 : 400,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {entry.display_name}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9px',
                  color: 'var(--color-fader)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {entry.rank_name} &middot; {entry.company_name}
              </span>
            </div>

            {/* Kills per event */}
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: 'var(--color-fade)',
                textAlign: 'right',
                whiteSpace: 'nowrap',
              }}
            >
              {typeof entry.kills_per_event === 'number'
                ? entry.kills_per_event.toFixed(1)
                : '—'}
            </span>

            {/* Kill count (flash-capable) */}
            <KillCount value={entry.total_kills} memberId={entry.member_id} />
          </div>
        );
      })}

      {entries.length === 0 && (
        <div
          style={{
            padding: '32px 12px',
            textAlign: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--color-fader)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          No data on file.
        </div>
      )}
    </div>
  );
}

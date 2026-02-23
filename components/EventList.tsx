import { Event } from '@/lib/types/database';

type EventWithKills = Event & { total_kills?: number };

interface EventListProps {
  event: EventWithKills;
}

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function parseUTCDate(dateStr: string): Date {
  // Parse as UTC to avoid timezone shifting the day
  const [year, month, day] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export default function EventList({ event }: EventListProps) {
  const date = parseUTCDate(event.event_date);
  const day = date.getUTCDate();
  const month = MONTH_ABBR[date.getUTCMonth()];

  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 0',
        borderBottom: '1px solid var(--color-dim)',
        alignItems: 'flex-start',
      }}
    >
      {/* Date box */}
      <div
        style={{
          width: 44,
          flexShrink: 0,
          background: 'var(--color-dim)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '6px 4px',
          gap: 2,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '28px',
            color: 'var(--color-white)',
            lineHeight: 1,
          }}
        >
          {day}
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
          {month}
        </span>
      </div>

      {/* Event details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 0 }}>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            color: 'var(--color-white)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {event.name}
        </span>

        {/* Badges row */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {event.region && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9px',
                color: 'var(--color-fader)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '2px 6px',
                border: '1px solid var(--color-dim)',
                background: 'var(--color-black)',
              }}
            >
              {event.region}
            </span>
          )}

          {event.event_type && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9px',
                color: 'var(--color-fader)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '2px 6px',
                border: '1px solid var(--color-dim)',
                background: 'var(--color-black)',
              }}
            >
              {event.event_type}
            </span>
          )}

          {typeof event.total_kills === 'number' && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9px',
                color: 'var(--color-red)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginLeft: 'auto',
              }}
            >
              {event.total_kills.toLocaleString()} kills
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

import { Announcement } from '@/lib/types/database';

interface AnnouncementCardProps {
  announcement: Announcement;
}

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTH_ABBR[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + '...';
}

export default function AnnouncementCard({ announcement }: AnnouncementCardProps) {
  const isPinned = announcement.is_pinned;

  return (
    <div
      style={{
        padding: '14px 0',
        borderBottom: '1px solid var(--color-dim)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Type label */}
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          textTransform: 'uppercase',
          letterSpacing: '0.10em',
          color: isPinned ? 'var(--color-red)' : 'var(--color-fade)',
        }}
      >
        {isPinned ? '◆ PINNED ORDERS' : 'NOTICE'}
      </span>

      {/* Title */}
      <span
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: '14px',
          color: 'var(--color-white)',
          lineHeight: 1.4,
          fontWeight: isPinned ? 600 : 400,
        }}
      >
        {announcement.title}
      </span>

      {/* Body preview */}
      {announcement.body && (
        <span
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '12px',
            color: 'var(--color-fade)',
            lineHeight: 1.5,
          }}
        >
          {truncate(announcement.body, 120)}
        </span>
      )}

      {/* Date */}
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: 'var(--color-fader)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          marginTop: 2,
        }}
      >
        {formatDate(announcement.created_at)}
      </span>
    </div>
  );
}

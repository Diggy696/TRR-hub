interface TickerBarProps {
  totalKills:    number
  nextEventName: string | null
  topPerformer:  string | null
}

export default function TickerBar({ totalKills, nextEventName, topPerformer }: TickerBarProps) {
  const parts = [
    `◆ THIS WEEK: ${totalKills} KILLS`,
    nextEventName ? `◆ NEXT EVENT: ${nextEventName}` : null,
    topPerformer  ? `◆ TOP PERFORMER: ${topPerformer}` : null,
    '◆ THE ROYAL RANGERS REGIMENT — HOLDFAST: NATIONS AT WAR',
  ].filter(Boolean).join('   ')

  return (
    <div
      style={{
        height: '32px',
        background: 'var(--color-red)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          whiteSpace: 'nowrap',
          fontSize: '11px',
          fontFamily: 'var(--font-mono, "DM Mono", monospace)',
          letterSpacing: '0.12em',
          color: 'var(--color-white)',
          animation: 'tick 30s linear infinite',
          paddingLeft: '100%',
        }}
      >
        {parts}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{parts}
      </div>
    </div>
  )
}

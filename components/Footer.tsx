export default function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--color-dim)',
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'var(--color-black)',
      }}
    >
      <span
        style={{
          fontSize: '9px',
          fontFamily: 'var(--font-mono, "DM Mono", monospace)',
          color: 'var(--color-fader)',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
        }}
      >
        The Royal Rangers Regiment
      </span>
      <span
        style={{
          fontSize: '9px',
          fontFamily: 'var(--font-mono, "DM Mono", monospace)',
          color: 'var(--color-fader)',
          letterSpacing: '0.12em',
        }}
      >
        Holdfast: Nations at War
      </span>
    </footer>
  )
}

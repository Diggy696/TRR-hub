export function SkeletonLeaderboardRow() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '28px 1fr auto auto', gap: '12px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-dim)' }}>
      <div style={{ width: '20px', height: '14px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ height: '14px', width: '140px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
        <div style={{ height: '10px', width: '80px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', opacity: 0.6 }} />
      </div>
      <div style={{ width: '50px', height: '14px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
      <div style={{ width: '28px', height: '18px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
    </div>
  )
}

export function SkeletonEventItem() {
  return (
    <div style={{ display: 'flex', gap: '12px', padding: '12px 0', borderBottom: '1px solid var(--color-dim)', alignItems: 'flex-start' }}>
      <div style={{ width: '40px', height: '44px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', flexShrink: 0 }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ height: '14px', width: '180px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
        <div style={{ height: '10px', width: '100px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', opacity: 0.6 }} />
      </div>
    </div>
  )
}

export function SkeletonAnnouncementItem() {
  return (
    <div style={{ padding: '14px 0', borderBottom: '1px solid var(--color-dim)' }}>
      <div style={{ height: '10px', width: '60px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '8px' }} />
      <div style={{ height: '14px', width: '200px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '6px' }} />
      <div style={{ height: '10px', width: '100%', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', opacity: 0.6 }} />
    </div>
  )
}

export function SkeletonMemberCard() {
  return (
    <div style={{ padding: '16px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
      <div style={{ height: '18px', width: '60%', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '8px' }} />
      <div style={{ height: '12px', width: '40%', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '6px' }} />
      <div style={{ height: '12px', width: '50%', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
    </div>
  )
}

export function SkeletonStatCard() {
  return (
    <div style={{ padding: '16px 20px', background: 'var(--color-mid)', border: '1px solid var(--color-dim)' }}>
      <div style={{ height: '10px', width: '80px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite', marginBottom: '10px' }} />
      <div style={{ height: '32px', width: '80px', background: 'var(--color-dim)', animation: 'shimmer 1.5s infinite' }} />
    </div>
  )
}

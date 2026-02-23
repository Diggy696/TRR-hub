'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { MemberWithRelations } from '@/lib/types/database'
import { composeName } from '@/lib/utils/nameUtils'

interface MembersClientProps {
  members:   MemberWithRelations[]
  companies: Array<{ id: string; name: string }>
}

export default function MembersClient({ members, companies }: MembersClientProps) {
  const [activeCompany, setActiveCompany] = useState<string>('all')
  const [search,        setSearch]        = useState('')

  const filtered = members.filter(m => {
    const matchesCompany = activeCompany === 'all' || m.company?.id === activeCompany
    const q = search.toLowerCase()
    const matchesSearch  = q === '' ||
      m.display_name.toLowerCase().includes(q) ||
      (m.rank?.name ?? '').toLowerCase().includes(q)
    return matchesCompany && matchesSearch
  })

  const countFor = (companyId: string) =>
    members.filter(m => m.company?.id === companyId).length

  return (
    <>
      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Company tabs */}
        <div style={{ display: 'flex', border: '1px solid var(--color-dim)' }}>
          <button
            onClick={() => setActiveCompany('all')}
            style={{
              fontFamily: 'var(--font-mono, "DM Mono", monospace)',
              fontSize: '10px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              padding: '8px 14px',
              background: activeCompany === 'all' ? 'var(--color-red)' : 'var(--color-mid)',
              color:  activeCompany === 'all' ? 'var(--color-white)' : 'var(--color-fade)',
              border: 'none',
              borderRight: '1px solid var(--color-dim)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            All ({members.length})
          </button>
          {companies.map(c => (
            <button
              key={c.id}
              onClick={() => setActiveCompany(c.id)}
              style={{
                fontFamily: 'var(--font-mono, "DM Mono", monospace)',
                fontSize: '10px',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                padding: '8px 14px',
                background: activeCompany === c.id ? 'var(--color-red)' : 'var(--color-mid)',
                color:  activeCompany === c.id ? 'var(--color-white)' : 'var(--color-fade)',
                border: 'none',
                borderRight: '1px solid var(--color-dim)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {c.name} ({countFor(c.id)})
            </button>
          ))}
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search members…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            fontFamily: 'var(--font-mono, "DM Mono", monospace)',
            fontSize: '11px',
            padding: '8px 12px',
            background: 'var(--color-mid)',
            color: 'var(--color-white)',
            border: '1px solid var(--color-dim)',
            outline: 'none',
            flex: 1,
            minWidth: '200px',
          }}
        />
      </div>

      {/* Member cards grid */}
      {filtered.length === 0 ? (
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-fader)' }}>No members found.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          {filtered.map(member => (
            <Link
              key={member.id}
              href={`/members/${member.id}`}
              style={{ textDecoration: 'none' }}
            >
              <div
                style={{
                  padding: '16px',
                  background: 'var(--color-mid)',
                  border: '1px solid var(--color-dim)',
                  transition: 'border-color 0.1s',
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-red)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-dim)')}
              >
                <div style={{ fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', fontSize: '18px', color: 'var(--color-white)', letterSpacing: '0.05em', marginBottom: '6px' }}>
                  {member.display_name}
                </div>
                {member.rank && (
                  <div style={{ fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '10px', color: 'var(--color-fade)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {member.rank.name}
                  </div>
                )}
                {member.company && (
                  <div style={{ fontFamily: 'var(--font-mono, "DM Mono", monospace)', fontSize: '10px', color: 'var(--color-fader)', letterSpacing: '0.08em' }}>
                    {member.company.name}
                  </div>
                )}
                {member.join_date && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--color-fader)', marginTop: '8px' }}>
                    Joined {new Date(member.join_date).toLocaleDateString('en', { month: 'short', year: 'numeric' })}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

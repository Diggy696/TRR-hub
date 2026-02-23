import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils/cn'

const badgeVariants = cva(
  'inline-flex items-center border px-2 py-0.5 text-xs font-semibold uppercase tracking-widest transition-colors',
  {
    variants: {
      variant: {
        default:     'border-[var(--color-dim)] bg-[var(--color-dim)] text-[var(--color-white)]',
        red:         'border-[var(--color-red)] bg-[var(--color-red)] text-[var(--color-white)]',
        outline:     'border-[var(--color-dim)] bg-transparent text-[var(--color-fade)]',
        admin:       'border-[#b8860b] bg-transparent text-[#ffd700]',
        linked:      'border-[#1a6b1a] bg-[#0d3d0d] text-[#4caf50]',
        unlinked:    'border-[var(--color-dim)] bg-transparent text-[var(--color-fade)]',
        invited:     'border-[#1a4a6b] bg-[#0d253d] text-[#64b5f6]',
        inactive:    'border-[#7f0000] bg-transparent text-[#f44336]',
        eu:          'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-white)]',
        na:          'border-[#4a2060] bg-[#4a2060] text-[var(--color-white)]',
        pinned:      'border-[#b8860b] bg-[#3d2d00] text-[#ffd700]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }

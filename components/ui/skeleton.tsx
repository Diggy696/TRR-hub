import { cn } from '@/lib/utils/cn'

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse bg-[var(--color-dim)]', className)}
      {...props}
    />
  )
}

export { Skeleton }

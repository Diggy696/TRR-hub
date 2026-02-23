import * as React from 'react'
import { cn } from '@/lib/utils/cn'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[60px] w-full border border-[var(--color-dim)] bg-[var(--color-mid)] px-3 py-2 text-sm text-[var(--color-white)] shadow-sm placeholder:text-[var(--color-fade)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-red)] disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'

export { Textarea }

import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** An empty or error state: what happened, and what to do next. */
export function Notice({
  title,
  children,
  action,
  isError = false,
  className,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  isError?: boolean
  className?: string
}) {
  return (
    <div role={isError ? 'alert' : undefined} className={cn('flex flex-col items-start gap-3 py-6', className)}>
      <h3 className="flex items-center gap-2 font-semibold">
        {isError && <TriangleAlert className="size-4 shrink-0 text-destructive" />}
        {title}
      </h3>
      {children && <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{children}</p>}
      {action}
    </div>
  )
}

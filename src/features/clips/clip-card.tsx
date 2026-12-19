import { Check, Download, LoaderCircle, TriangleAlert } from 'lucide-react'
import type { Clip, ClipAspect } from '@/api/types'
import { Button } from '@/components/ui/button'
import { jobStatusText } from '@/features/jobs/status-text'
import { addRender } from '@/features/jobs/runner'
import { isActive, useRenderJob } from '@/features/jobs/store'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { startDownload } from './download'

interface ClipCardProps {
  clip: Clip
  aspect: ClipAspect
  selected: boolean
  onSelect: () => void
}

export function ClipCard({ clip, aspect, selected, onSelect }: ClipCardProps) {
  const job = useRenderJob(clip.id)
  const rendered = clip.url !== null

  return (
    <li
      className={cn(
        'relative flex items-start gap-3 rounded-lg p-3 transition-colors',
        selected ? 'bg-accent' : 'hover:bg-card',
      )}
    >
      <div className="min-w-0 flex-1">
        <button
          onClick={onSelect}
          aria-current={selected}
          className="text-left leading-snug font-medium after:absolute after:inset-0 after:rounded-lg"
        >
          {clip.title}
        </button>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {formatTime(clip.start_seconds)}–{formatTime(clip.end_seconds)} · {Math.floor(clip.end_seconds) - Math.floor(clip.start_seconds)}s · Score{' '}
          {clip.score}/10
        </p>
        {job ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            {isActive(job) ? (
              <LoaderCircle className="size-3.5 animate-spin text-primary" />
            ) : (
              <TriangleAlert className="size-3.5 text-destructive" />
            )}
            {jobStatusText(job)}
          </p>
        ) : (
          rendered && (
            <p className="mt-1 flex items-center gap-1.5 text-sm">
              <Check className="size-3.5 text-primary" /> Rendered {clip.aspect === '9:16' ? '9:16' : 'original shape'}
            </p>
          )
        )}
      </div>
      {!isActive(job) &&
        (rendered ? (
          <Button
            size="icon-sm"
            variant="secondary"
            className={cn('relative hover:bg-input', selected && 'bg-input')}
            aria-label={`Download ${clip.title}`}
            title="Download"
            onClick={() => startDownload(clip)}
          >
            <Download />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            className={cn('relative hover:bg-input', selected && 'bg-input')}
            aria-label={`Render ${clip.title}`}
            onClick={() => addRender(clip, aspect)}
          >
            Render
          </Button>
        ))}
    </li>
  )
}

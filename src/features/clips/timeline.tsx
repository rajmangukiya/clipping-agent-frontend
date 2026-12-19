import type { Clip } from '@/api/types'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface TimelineProps {
  clips: Clip[]
  duration: number
  time: number
  selectedId: string | null
  onSelect: (clip: Clip) => void
  onSeek: (seconds: number) => void
}

/** The whole video as one strip, with each clip where it happens. */
export function Timeline({ clips, duration, time, selectedId, onSelect, onSeek }: TimelineProps) {
  const percent = (seconds: number) => `${Math.min(100, (seconds / duration) * 100)}%`

  return (
    <div>
      <div
        className="relative h-12 cursor-pointer overflow-hidden rounded-md bg-card"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          onSeek(((event.clientX - box.left) / box.width) * duration)
        }}
      >
        {clips.map((clip) => (
          <button
            key={clip.id}
            aria-label={`${clip.title}, ${formatTime(clip.start_seconds)} to ${formatTime(clip.end_seconds)}`}
            title={clip.title}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(clip)
            }}
            className={cn(
              'absolute inset-y-1.5 min-w-2 rounded-sm transition-colors -outline-offset-2',
              clip.id === selectedId ? 'bg-primary' : 'bg-primary/35 hover:bg-primary/60',
            )}
            style={{ left: percent(clip.start_seconds), width: percent(clip.end_seconds - clip.start_seconds) }}
          />
        ))}
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground" style={{ left: percent(time) }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{formatTime(time)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  )
}

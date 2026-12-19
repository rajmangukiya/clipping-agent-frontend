import type { Transcript } from '@/api/types'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface TranscriptViewProps {
  transcript: Transcript
  time: number
  onSeek: (seconds: number) => void
}

export function TranscriptView({ transcript, time, onSeek }: TranscriptViewProps) {
  if (transcript.segments.length === 0) {
    return <p className="py-6 text-sm text-muted-foreground">No speech was found in this video.</p>
  }
  return (
    <ol className="py-2">
      {transcript.segments.map((segment) => {
        const current = time >= segment.start && time < segment.end
        return (
          <li key={segment.start} className="[contain-intrinsic-size:auto_3rem] [content-visibility:auto]">
            <button
              onClick={() => onSeek(segment.start)}
              aria-current={current}
              className={cn(
                'flex w-full gap-3 rounded-md px-3 py-2 text-left text-sm leading-relaxed -outline-offset-2 hover:bg-card',
                current ? 'bg-accent' : 'text-muted-foreground',
              )}
            >
              <span className="w-13 shrink-0 tabular-nums">{formatTime(segment.start)}</span>
              <span className="text-foreground">{segment.text.trim()}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

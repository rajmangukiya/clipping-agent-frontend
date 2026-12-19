import { useQuery } from '@tanstack/react-query'
import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import type { Video } from '@/api/types'
import { clipsQuery } from '@/features/clips/api'
import { jobStatusText } from '@/features/jobs/status-text'
import { belongsTo, useJobs } from '@/features/jobs/store'
import { formatDate, formatTime, plural } from '@/lib/format'

export function VideoCard({ video }: { video: Video }) {
  const job = useJobs().find((candidate) => belongsTo(candidate, video.id))
  const { data: clips } = useQuery(clipsQuery(video.id))
  const rendered = clips?.filter((clip) => clip.status === 'rendered').length ?? 0

  return (
    <Link to={`/videos/${video.id}`} className="group block rounded-lg">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-card">
        <video
          src={`${video.url}#t=${Math.min(5, (video.duration_seconds ?? 2) / 2)}`}
          preload="metadata"
          muted
          playsInline
          tabIndex={-1}
          aria-hidden
          className="size-full object-cover transition-opacity group-hover:opacity-80"
        />
        {video.duration_seconds !== null && (
          <span className="absolute right-2 bottom-2 rounded-sm bg-black/75 px-1.5 py-0.5 text-xs font-medium tabular-nums">
            {formatTime(video.duration_seconds)}
          </span>
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 leading-snug font-medium group-hover:underline">
        {video.title ?? video.original_filename}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        {job ? (
          <>
            {job.status === 'failed' ? (
              <TriangleAlert className="size-3.5 text-destructive" />
            ) : (
              <LoaderCircle className="size-3.5 animate-spin text-primary" />
            )}
            {jobStatusText(job)}
          </>
        ) : (
          [
            clips && (clips.length ? plural(clips.length, 'clip') : 'No clips yet'),
            rendered > 0 && `${rendered} rendered`,
            formatDate(video.created_at),
          ]
            .filter(Boolean)
            .join(' · ')
        )}
      </p>
    </Link>
  )
}

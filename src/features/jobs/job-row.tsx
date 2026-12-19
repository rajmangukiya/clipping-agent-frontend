import { LoaderCircle, RotateCcw, TriangleAlert, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/format'
import { dismissJob, retryJob } from './runner'
import { jobStatusText } from './status-text'
import type { Job } from './store'

export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <span className="tabular-nums">{formatTime((now - since) / 1000)}</span>
}

export function JobRow({ job, showLabel = true }: { job: Job; showLabel?: boolean }) {
  const failed = job.status === 'failed'
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-lg bg-card px-4 py-3">
      {failed ? (
        <TriangleAlert className="size-5 shrink-0 text-destructive" />
      ) : (
        <LoaderCircle className="size-5 shrink-0 animate-spin text-primary" />
      )}
      <div className="min-w-0 flex-1">
        {showLabel &&
          ('videoId' in job ? (
            <Link to={`/videos/${job.videoId}`} className="block truncate text-sm font-medium hover:underline">
              {job.label}
            </Link>
          ) : (
            <p className="truncate text-sm font-medium">{job.label}</p>
          ))}
        <p className="text-sm text-muted-foreground" role={failed ? 'alert' : undefined}>
          {jobStatusText(job)}
          {failed && job.error && `: ${job.error}`}
          {(job.status === 'running' || job.status === 'checking') && (
            <>
              {' '}
              for <Elapsed since={job.startedAt} />
            </>
          )}
        </p>
      </div>
      {failed && (
        <Button size="sm" variant="secondary" onClick={() => retryJob(job)}>
          <RotateCcw /> Try again
        </Button>
      )}
      {(failed || job.status === 'checking') && (
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={failed ? 'Dismiss' : 'Stop waiting'}
          title={failed ? 'Dismiss' : 'Stop waiting for this task'}
          onClick={() => dismissJob(job)}
        >
          <X />
        </Button>
      )}
      {job.kind === 'upload' && !failed && (
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-input">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${job.progress * 100}%` }} />
        </div>
      )}
    </div>
  )
}

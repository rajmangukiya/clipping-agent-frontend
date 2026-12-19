import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Scissors, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import type { Clip, ClipAspect } from '@/api/types'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Segmented } from '@/components/ui/segmented'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { clipsQuery } from '@/features/clips/api'
import { ClipCard } from '@/features/clips/clip-card'
import { ClipDetails } from '@/features/clips/clip-details'
import { Player, type SeekRequest } from '@/features/clips/player'
import { Timeline } from '@/features/clips/timeline'
import { JobRow } from '@/features/jobs/job-row'
import { addRender, dismissJob, prepareVideo } from '@/features/jobs/runner'
import { belongsTo, isActive, useJobs } from '@/features/jobs/store'
import { transcriptQuery } from '@/features/transcripts/api'
import { TranscriptView } from '@/features/transcripts/transcript-view'
import { deleteVideo, videoQuery } from '@/features/videos/api'
import { formatDate, formatSize, formatTime } from '@/lib/format'

const ASPECT_KEY = 'clipping-agent.aspect'

export function VideoPage() {
  const { videoId = '' } = useParams()
  return <Workspace key={videoId} videoId={videoId} />
}

function Workspace({ videoId }: { videoId: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const video = useQuery(videoQuery(videoId))
  const transcript = useQuery(transcriptQuery(videoId))
  const clips = useQuery(clipsQuery(videoId))
  const jobs = useJobs().filter((job) => belongsTo(job, videoId))

  const [time, setTime] = useState(0)
  const [seek, setSeek] = useState<SeekRequest | null>(null)
  const [showSource, setShowSource] = useState(false)
  const [aspect, setAspect] = useState<ClipAspect>(() =>
    localStorage.getItem(ASPECT_KEY) === 'original' ? 'original' : '9:16',
  )

  const remove = useMutation({
    mutationFn: () => deleteVideo(videoId),
    onSuccess: ({ files_not_deleted }) => {
      jobs.forEach(dismissJob)
      queryClient.removeQueries({ queryKey: ['videos', 'detail', videoId] })
      void queryClient.invalidateQueries({ queryKey: ['videos', 'list'] })
      toast(files_not_deleted.length ? 'Video deleted, but some stored files were left behind' : 'Video deleted')
      void navigate('/')
    },
    onError: (error) => toast.error(`The video wasn't deleted: ${error.message}`),
  })

  if (video.isPending) {
    return <main className="m-4 flex-1 animate-pulse rounded-xl bg-card sm:m-6" aria-busy="true" aria-label="Loading video" />
  }
  if (video.error) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6">
        <Notice
          isError
          title="This video didn't load"
          action={
            <Button asChild variant="secondary">
              <Link to="/">Back to your videos</Link>
            </Button>
          }
        >
          {video.error.message}
        </Notice>
      </main>
    )
  }

  const title = video.data.title ?? video.data.original_filename
  const items = clips.data ?? []
  const selected = items.find((clip) => clip.id === params.get('clip')) ?? null
  const duration = video.data.duration_seconds ?? transcript.data?.duration_seconds ?? 0
  const showsRendered = selected?.url && !showSource
  const prepareJob = jobs.find((job) => job.kind === 'transcribe' || job.kind === 'suggest')
  const working = jobs.some(isActive)
  const unrendered = items.filter((clip) => !clip.url && !jobs.some((job) => job.id === `render:${clip.id}` && isActive(job)))

  function changeAspect(next: ClipAspect) {
    setAspect(next)
    localStorage.setItem(ASPECT_KEY, next)
  }

  function select(clip: Clip) {
    setParams({ clip: clip.id }, { replace: true })
    setShowSource(false)
    setSeek({ start: clip.start_seconds, end: clip.end_seconds, play: !clip.url })
    scrollTo({ top: 0, behavior: 'smooth' }) // on phones the player is above the list
  }

  function seekSource(seconds: number) {
    setShowSource(true)
    setSeek({ start: seconds, play: true })
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  function previewSource(clip: Clip) {
    setShowSource(true)
    setSeek({ start: clip.start_seconds, end: clip.end_seconds, play: true })
  }

  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col px-4 pb-8 sm:px-6 lg:min-h-0 lg:pb-0">
      <title>{`${title} · Clipping Agent`}</title>
      <header className="flex items-center gap-2 py-4">
        <Button asChild variant="ghost" size="icon" className="-ml-2">
          <Link to="/" aria-label="Back to your videos">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">{title}</h1>
          <p className="truncate text-sm text-muted-foreground">
            {[
              duration > 0 && formatTime(duration),
              video.data.width && `${video.data.width}×${video.data.height}`,
              formatSize(video.data.size_bytes),
              `Added ${formatDate(video.data.created_at)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete video"
              title={working ? 'Wait for the current task to finish before deleting' : 'Delete video'}
              disabled={working || remove.isPending}
            >
              <Trash2 />
            </Button>
          }
          title="Delete this video?"
          description="This removes the video, its transcript and every clip made from it. It can't be undone."
          confirmLabel="Delete video"
          onConfirm={() => remove.mutate()}
        />
      </header>

      <div className="grid flex-1 grid-cols-1 gap-x-8 gap-y-6 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-5 lg:overflow-y-auto lg:pr-1 lg:pb-8">
          {showsRendered ? (
            <Player
              key={selected.id}
              src={selected.url!}
              vertical={selected.aspect === '9:16'}
              onExpired={() => void clips.refetch()}
            />
          ) : (
            <Player src={video.data.url} seek={seek} onTime={setTime} onExpired={() => void video.refetch()} />
          )}

          {selected?.url && (
            <Segmented
              label="What to play"
              value={showSource ? 'source' : 'clip'}
              onChange={(value) => (value === 'clip' ? setShowSource(false) : previewSource(selected))}
              options={[
                { value: 'clip', label: 'Finished clip' },
                { value: 'source', label: 'Full video' },
              ]}
            />
          )}
          {duration > 0 && (
            <Timeline
              clips={items}
              duration={duration}
              time={showsRendered ? selected.start_seconds : time}
              selectedId={selected?.id ?? null}
              onSelect={select}
              onSeek={seekSource}
            />
          )}
          {selected ? (
            <ClipDetails clip={selected} aspect={aspect} onAspectChange={changeAspect} />
          ) : (
            items.length > 0 && <p className="text-muted-foreground">Pick a clip to preview it before rendering.</p>
          )}
        </div>

        <Tabs defaultValue="clips" className="flex min-w-0 flex-col lg:min-h-0">
          <TabsList>
            <TabsTrigger value="clips">Clips{items.length > 0 && ` (${items.length})`}</TabsTrigger>
            <TabsTrigger value="transcript">Transcript</TabsTrigger>
          </TabsList>

          <TabsContent value="clips" className="lg:min-h-0 lg:overflow-y-auto lg:pb-8">
            {prepareJob && (
              <div className="mt-4">
                <JobRow job={prepareJob} showLabel={false} />
                {isActive(prepareJob) && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    Long videos take a while. You can leave this page: clips appear here when they're ready.
                  </p>
                )}
              </div>
            )}
            {clips.isPending ? (
              <div className="mt-4 h-40 animate-pulse rounded-lg bg-card" aria-busy="true" aria-label="Loading clips" />
            ) : clips.error ? (
              <Notice
                isError
                title="Clips didn't load"
                action={
                  <Button variant="secondary" onClick={() => void clips.refetch()}>
                    Try again
                  </Button>
                }
              >
                {clips.error.message}
              </Notice>
            ) : items.length > 0 ? (
              <>
                {unrendered.length > 1 && (
                  <Button
                    variant="secondary"
                    className="mt-4 w-full"
                    onClick={() => unrendered.forEach((clip) => addRender(clip, aspect))}
                  >
                    <Scissors /> Render {unrendered.length === items.length ? 'all' : 'the other'} {unrendered.length}{' '}
                    clips in {aspect === '9:16' ? '9:16' : 'original shape'}
                  </Button>
                )}
                <ul className="mt-3 space-y-1">
                  {items.map((clip) => (
                    <ClipCard
                      key={clip.id}
                      clip={clip}
                      aspect={aspect}
                      selected={clip.id === selected?.id}
                      onSelect={() => select(clip)}
                    />
                  ))}
                </ul>
              </>
            ) : (
              !prepareJob && (
                <Notice
                  title="No clips yet"
                  action={<Button onClick={() => prepareVideo(videoId, title)}>Find clips</Button>}
                >
                  {transcript.data
                    ? 'The transcript is ready. Find clips to have the strongest moments picked from it.'
                    : 'Find clips to transcribe this video and have its strongest moments picked for you.'}
                </Notice>
              )
            )}
          </TabsContent>

          <TabsContent value="transcript" className="lg:min-h-0 lg:overflow-y-auto lg:pb-8">
            {transcript.isPending ? (
              <div className="mt-4 h-40 animate-pulse rounded-lg bg-card" aria-busy="true" aria-label="Loading transcript" />
            ) : transcript.error ? (
              <Notice isError title="The transcript didn't load">
                {transcript.error.message}
              </Notice>
            ) : transcript.data ? (
              <TranscriptView transcript={transcript.data} time={showsRendered ? -1 : time} onSeek={seekSource} />
            ) : (
              <Notice title="No transcript yet">It's created when you find clips for this video.</Notice>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

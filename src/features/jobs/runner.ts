import { toast } from 'sonner'
import { ApiError, ConnectionLostError } from '@/api/client'
import { filePath } from '@/api/media-url'
import { queryClient } from '@/api/query-client'
import type { Clip, ClipAspect, Video } from '@/api/types'
import { clipsQuery, getClip, listClips, renderClip, suggestClips } from '@/features/clips/api'
import { createTranscript, findTranscript, transcriptQuery } from '@/features/transcripts/api'
import { importVideo, listVideos, uploadVideo } from '@/features/videos/api'
import { plural } from '@/lib/format'
import { isActive, jobStore, type Job } from './store'

// The API holds each request open until the work is done, and browsers allow six connections per host:
// three leaves room for normal page requests.
const MAX_PARALLEL = 3
const CHECK_EVERY_MS = 5_000
const MINUTE = 60_000
const GIVE_UP_AFTER_MS: Record<Job['kind'], number> = {
  upload: 0,
  import: 120 * MINUTE,
  transcribe: 240 * MINUTE,
  suggest: 5 * MINUTE,
  render: 30 * MINUTE,
}

const files = new Map<string, File>()
let running = 0
let navigateTo: (path: string) => void = () => {}

export function setNavigator(navigate: (path: string) => void) {
  navigateTo = navigate
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Same run of the same job: false once it was dismissed or started again. */
const isCurrent = (job: Job) => jobStore.get(job.id)?.startedAt === job.startedAt

function start(job: Job): Promise<unknown> {
  switch (job.kind) {
    case 'upload': {
      const file = files.get(job.id)
      if (!file) throw new Error('Choose the file again to upload it')
      return uploadVideo(file, (progress) => isCurrent(job) && jobStore.patch(job.id, { progress }))
    }
    case 'import':
      return importVideo(job.url)
    case 'transcribe':
      return createTranscript(job.videoId)
    case 'suggest':
      // two tabs asking at once would store two sets of clips
      return navigator.locks.request(job.id, () => suggestClips(job.videoId))
    case 'render':
      return renderClip(job.clipId, job.aspect, job.force)
  }
}

/** The stored link is the site's own version: youtu.be/ID becomes youtube.com/watch?v=ID. */
function sourceId(url: string) {
  const { pathname, searchParams } = new URL(url)
  return searchParams.get('v') ?? pathname.split('/').filter(Boolean).at(-1)
}

/** Looks for the finished result without starting the work again; null while it is not there. */
async function find(job: Job): Promise<unknown> {
  switch (job.kind) {
    case 'upload':
      return null
    case 'import': {
      const { items } = await listVideos()
      const isSame = ({ source_url, created_at }: Video) =>
        source_url && sourceId(source_url) === sourceId(job.url) && Date.parse(created_at) > job.startedAt
      return items.find(isSame) ?? null
    }
    case 'transcribe':
      return findTranscript(job.videoId)
    case 'suggest': {
      const clips = await listClips(job.videoId)
      return clips.length ? clips : null
    }
    case 'render': {
      const clip = await getClip(job.clipId)
      return clip.url && clip.aspect === job.aspect && filePath(clip.url) !== job.replaces ? clip : null
    }
  }
}

async function watch(job: Job): Promise<unknown> {
  jobStore.patch(job.id, { status: 'checking' })
  while (isCurrent(job)) {
    try {
      const result = await find(job)
      if (result) return result
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw error
    }
    if (Date.now() - job.startedAt > GIVE_UP_AFTER_MS[job.kind]) {
      throw new Error('No result came back. It may have stopped on the server.')
    }
    await sleep(CHECK_EVERY_MS)
  }
  return null
}

async function perform(job: Job): Promise<unknown> {
  try {
    return await start(job)
  } catch (error) {
    if (error instanceof ConnectionLostError && job.kind !== 'upload') return watch(job)
    throw error
  }
}

function finish(job: Job, result: unknown) {
  files.delete(job.id)
  switch (job.kind) {
    case 'upload':
    case 'import': {
      const video = result as Video
      void queryClient.invalidateQueries({ queryKey: ['videos'] })
      prepareVideo(video.id, video.title ?? video.original_filename)
      break
    }
    case 'transcribe':
      void queryClient.invalidateQueries(transcriptQuery(job.videoId))
      enqueue({ ...base(`suggest:${job.videoId}`, job.label), kind: 'suggest', videoId: job.videoId })
      break
    case 'suggest': {
      const count = (result as Clip[]).length
      void queryClient.invalidateQueries(clipsQuery(job.videoId))
      const path = `/videos/${job.videoId}`
      const action = location.pathname === path ? undefined : { label: 'Open', onClick: () => navigateTo(path) }
      if (count) toast.success(`${plural(count, 'clip')} found in ${job.label}`, { action })
      else toast(`No strong clips found in ${job.label}`, { action })
      break
    }
    case 'render':
      void queryClient.invalidateQueries(clipsQuery(job.videoId))
      toast.success(`Rendered ${job.label}`, {
        action: { label: 'View', onClick: () => navigateTo(`/videos/${job.videoId}?clip=${job.clipId}`) },
      })
  }
}

async function settle(job: Job, work: Promise<unknown>) {
  try {
    const result = await work
    if (!isCurrent(job)) return
    jobStore.remove(job.id)
    finish(job, result)
  } catch (error) {
    if (!isCurrent(job)) return
    jobStore.patch(job.id, { status: 'failed', error: error instanceof Error ? error.message : String(error) })
  }
}

function runNext() {
  while (running < MAX_PARALLEL) {
    const queued = jobStore.all().find((job) => job.status === 'queued')
    if (!queued) return
    const job: Job = { ...queued, status: 'running', startedAt: Date.now() }
    jobStore.put(job)
    running += 1
    void settle(job, perform(job)).finally(() => {
      running -= 1
      runNext()
    })
  }
}

const base = (id: string, label: string) => ({ id, label, status: 'queued' as const, startedAt: Date.now() })

function enqueue(job: Job) {
  if (isActive(jobStore.get(job.id))) return
  jobStore.put(job)
  runNext()
}

export function addUpload(file: File) {
  const id = `upload:${crypto.randomUUID()}`
  files.set(id, file)
  enqueue({ ...base(id, file.name), kind: 'upload', progress: 0 })
}

export function addImport(url: string) {
  enqueue({ ...base(`import:${url}`, url.replace(/^https?:\/\/(www\.)?/, '')), kind: 'import', url })
}

/** Transcribe, then suggest clips. Both steps return the stored result when it already exists. */
export function prepareVideo(videoId: string, label: string) {
  jobStore.remove(`suggest:${videoId}`)
  enqueue({ ...base(`transcribe:${videoId}`, label), kind: 'transcribe', videoId })
}

export function addRender(clip: Clip, aspect: ClipAspect, force = false) {
  enqueue({
    ...base(`render:${clip.id}`, clip.title),
    kind: 'render',
    videoId: clip.video_id,
    clipId: clip.id,
    aspect,
    force,
    replaces: clip.url && filePath(clip.url),
  })
}

export function retryJob(job: Job) {
  enqueue({ ...job, ...base(job.id, job.label) })
}

export function dismissJob(job: Job) {
  files.delete(job.id)
  jobStore.remove(job.id)
}

/** After a page reload: pick up the work the server was already doing. */
export function resumeJobs() {
  for (const job of jobStore.all()) {
    if (job.kind === 'upload') {
      jobStore.remove(job.id)
      if (isActive(job)) toast.error(`The upload of ${job.label} stopped when the page reloaded. Add it again.`)
    } else if (job.status === 'running' || job.status === 'checking') {
      void settle(job, watch(job))
    }
  }
  runNext()

  window.addEventListener('beforeunload', (event) => {
    if (jobStore.all().some((job) => job.kind === 'upload' && isActive(job))) event.preventDefault()
  })
}

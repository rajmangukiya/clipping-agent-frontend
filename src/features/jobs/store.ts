import { useSyncExternalStore } from 'react'
import type { ClipAspect } from '@/api/types'

interface JobBase {
  id: string
  label: string
  /** checking = the connection dropped or the page reloaded; watching for the server's result */
  status: 'queued' | 'running' | 'checking' | 'failed'
  startedAt: number
  error?: string
}

export type Job = JobBase &
  (
    | { kind: 'upload'; progress: number }
    | { kind: 'import'; url: string }
    | { kind: 'transcribe'; videoId: string }
    | { kind: 'suggest'; videoId: string }
    | { kind: 'render'; videoId: string; clipId: string; aspect: ClipAspect; force: boolean; replaces: string | null }
  )

const STORAGE_KEY = 'clipping-agent.jobs'

function load(): Job[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

let jobs: Job[] = load()
const listeners = new Set<() => void>()

function set(next: Job[]) {
  jobs = next
  localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs))
  listeners.forEach((notify) => notify())
}

export const jobStore = {
  all: () => jobs,
  get: (id: string) => jobs.find((job) => job.id === id),
  put: (job: Job) => set([...jobs.filter(({ id }) => id !== job.id), job]),
  patch: (id: string, change: Partial<JobBase> & { progress?: number }) =>
    set(jobs.map((job) => (job.id === id ? ({ ...job, ...change } as Job) : job))),
  remove: (id: string) => set(jobs.filter((job) => job.id !== id)),
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useJobs = () => useSyncExternalStore(subscribe, jobStore.all)

export const isActive = (job: Job | undefined) => job !== undefined && job.status !== 'failed'

export const belongsTo = (job: Job, videoId: string) => 'videoId' in job && job.videoId === videoId

export const useRenderJob = (clipId: string) => useJobs().find((job) => job.id === `render:${clipId}`)

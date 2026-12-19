import type { Job } from './store'

const ACTIVE_LABEL: Record<Job['kind'], string> = {
  upload: 'Uploading',
  import: 'Downloading from link',
  transcribe: 'Transcribing speech',
  suggest: 'Picking the best moments',
  render: 'Rendering clip',
}

const FAILED_LABEL: Record<Job['kind'], string> = {
  upload: 'Upload failed',
  import: 'Download failed',
  transcribe: 'Transcription failed',
  suggest: 'Could not pick clips',
  render: 'Render failed',
}

export function jobStatusText(job: Job) {
  if (job.status === 'failed') return FAILED_LABEL[job.kind]
  if (job.status === 'queued') return 'Waiting for other tasks'
  if (job.kind === 'upload') return job.progress < 1 ? `Uploading ${Math.round(job.progress * 100)}%` : 'Saving video'
  return ACTIVE_LABEL[job.kind]
}

import { Copy, Download, RefreshCw, Scissors } from 'lucide-react'
import { toast } from 'sonner'
import type { Clip, ClipAspect } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { JobRow } from '@/features/jobs/job-row'
import { addRender } from '@/features/jobs/runner'
import { isActive, useRenderJob } from '@/features/jobs/store'
import { startDownload } from './download'

const FRAMING = {
  speaker: 'Framing follows whoever is talking.',
  face: 'Framing follows the face on screen.',
  centre: 'Framing is a fixed centre crop.',
}

interface ClipDetailsProps {
  clip: Clip
  aspect: ClipAspect
  onAspectChange: (aspect: ClipAspect) => void
}

export function ClipDetails({ clip, aspect, onAspectChange }: ClipDetailsProps) {
  const job = useRenderJob(clip.id)
  const rendered = clip.url !== null
  const upToDate = rendered && clip.aspect === aspect

  async function copyTitle() {
    await navigator.clipboard.writeText(clip.title)
    toast('Title copied')
  }

  return (
    <section aria-label="Selected clip">
      <div className="flex items-start gap-2">
        <h2 className="text-xl leading-snug font-semibold">{clip.title}</h2>
        <Button size="icon-sm" variant="ghost" aria-label="Copy title" title="Copy title" onClick={() => void copyTitle()}>
          <Copy />
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {rendered && (
          <Button onClick={() => startDownload(clip)}>
            <Download /> Download
          </Button>
        )}
        <Segmented
          label="Clip shape"
          value={aspect}
          onChange={onAspectChange}
          options={[
            { value: '9:16', label: 'Vertical 9:16' },
            { value: 'original', label: 'Original' },
          ]}
        />
        {!isActive(job) && (
          <Button
            variant={rendered ? 'secondary' : 'default'}
            onClick={() => addRender(clip, aspect, upToDate)}
            title={rendered ? 'Replaces the current file' : undefined}
          >
            {upToDate ? <RefreshCw /> : <Scissors />}
            {upToDate ? 'Render again' : rendered ? 'Render in this shape' : 'Render clip'}
          </Button>
        )}
      </div>
      {job && (
        <div className="mt-3">
          <JobRow job={job} showLabel={false} />
        </div>
      )}

      <p className="mt-5 max-w-prose leading-relaxed">{clip.reason}</p>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">“{clip.text.trim()}”</p>
      {clip.framing && <p className="mt-3 text-sm text-muted-foreground">{FRAMING[clip.framing]}</p>}
    </section>
  )
}

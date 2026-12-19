import { Link2, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { addImport, addUpload } from '@/features/jobs/runner'

const EXTENSIONS = ['.mp4', '.mov', '.webm', '.mkv']

function addFiles(files: Iterable<File>) {
  for (const file of files) {
    if (EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) addUpload(file)
    else toast.error(`${file.name} is not a supported video. Use MP4, MOV, WebM or MKV.`)
  }
}

function asUrl(text: string) {
  const value = text.trim()
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    return url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

/** True while files are dragged anywhere over the window; dropping them adds them. */
function useFileDrop() {
  const [dragging, setDragging] = useState(false)
  useEffect(() => {
    let depth = 0
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files')
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return
      depth += 1
      setDragging(true)
    }
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragging(false)
    }
    const over = (event: DragEvent) => hasFiles(event) && event.preventDefault()
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      depth = 0
      setDragging(false)
      addFiles(event.dataTransfer!.files)
    }
    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('dragenter', enter, { signal })
    window.addEventListener('dragleave', leave, { signal })
    window.addEventListener('dragover', over, { signal })
    window.addEventListener('drop', drop, { signal })
    return () => controller.abort()
  }, [])
  return dragging
}

export function AddVideo() {
  const [link, setLink] = useState('')
  const [error, setError] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const dragging = useFileDrop()

  function submit(event: FormEvent) {
    event.preventDefault()
    const url = asUrl(link)
    if (!url) {
      setError('Paste a full video link, such as https://youtu.be/…')
      return
    }
    addImport(url)
    setLink('')
    setError(null)
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <form
          onSubmit={submit}
          noValidate
          className="flex flex-1 items-center gap-2 rounded-lg border border-input bg-card p-1.5 pl-4 focus-within:border-ring"
        >
          <Link2 className="size-5 shrink-0 text-muted-foreground" />
          <label htmlFor="video-link" className="sr-only">
            Video link
          </label>
          <input
            id="video-link"
            type="url"
            value={link}
            onChange={(event) => {
              setLink(event.target.value)
              setError(null)
            }}
            placeholder="Paste a YouTube link"
            autoComplete="off"
            aria-invalid={error !== null}
            aria-describedby={error ? 'video-link-error' : undefined}
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit">Get clips</Button>
        </form>
        <Button variant="secondary" className="h-13.5 px-5" onClick={() => picker.current?.click()}>
          <Upload /> Upload a file
        </Button>
        <input
          ref={picker}
          type="file"
          accept={EXTENSIONS.join(',')}
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files ?? [])
            event.target.value = ''
          }}
        />
      </div>
      {error ? (
        <p id="video-link-error" role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Or drop a video anywhere on this page. MP4, MOV, WebM and MKV work.
        </p>
      )}
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-xl border-2 border-dashed border-primary bg-background/90 text-2xl font-semibold">
          Drop to upload
        </div>
      )}
    </div>
  )
}

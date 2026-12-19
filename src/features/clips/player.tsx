import { useEffect, useRef, useState } from 'react'
import { forgetUrl } from '@/api/media-url'
import { cn } from '@/lib/utils'

export interface SeekRequest {
  start: number
  /** pause here, to preview just a clip */
  end?: number
  play: boolean
}

interface PlayerProps {
  src: string
  vertical?: boolean
  seek?: SeekRequest | null
  onTime?: (seconds: number) => void
  /** the link stopped working: load a fresh one */
  onExpired: () => void
}

export function Player({ src, vertical = false, seek, onTime, onExpired }: PlayerProps) {
  const video = useRef<HTMLVideoElement>(null)
  const stopAt = useRef<number | undefined>(undefined)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const retried = useRef(false)

  useEffect(() => {
    const element = video.current
    if (!element || !seek) return
    stopAt.current = seek.end
    element.currentTime = seek.start
    // browsers may refuse to start playback without a click; the controls still work
    if (seek.play) element.play().catch(() => {})
  }, [seek])

  function handleTime() {
    const element = video.current!
    onTime?.(element.currentTime)
    if (stopAt.current !== undefined && element.currentTime >= stopAt.current) {
      element.pause()
      stopAt.current = undefined
    }
  }

  return (
    <div className="relative grid h-[min(46vh,34rem)] place-items-center overflow-hidden rounded-xl bg-black">
      <video
        ref={video}
        src={src}
        controls
        playsInline
        preload="metadata"
        onTimeUpdate={handleTime}
        onLoadedData={() => {
          retried.current = false
          setFailedSrc(null)
        }}
        onError={() => {
          if (retried.current) {
            setFailedSrc(src)
            return
          }
          retried.current = true
          forgetUrl(src)
          onExpired()
        }}
        className={cn('h-full max-h-[inherit] min-h-0', vertical ? 'aspect-9/16' : 'w-full object-contain')}
      />
      {failedSrc === src && (
        <p role="alert" className="absolute inset-0 grid place-items-center bg-black p-6 text-center text-sm">
          This video can't be played here. Your browser may not support its format.
        </p>
      )}
    </div>
  )
}

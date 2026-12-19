import { toast } from 'sonner'
import type { Clip } from '@/api/types'
import { downloadClip } from './api'

export function startDownload(clip: Clip) {
  downloadClip(clip.id).catch((error: Error) => toast.error(`Download failed: ${error.message}`))
}

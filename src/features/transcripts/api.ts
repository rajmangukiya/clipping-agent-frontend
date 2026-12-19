import { queryOptions } from '@tanstack/react-query'
import { ApiError, request } from '@/api/client'
import type { Transcript } from '@/api/types'

export const createTranscript = (videoId: string) =>
  request<Transcript>(`/videos/${videoId}/transcript`, { method: 'POST' })

/** null when the video has not been transcribed yet. */
export async function findTranscript(videoId: string): Promise<Transcript | null> {
  try {
    return await request<Transcript>(`/videos/${videoId}/transcript`)
  } catch (error) {
    if (error instanceof ApiError && error.code === 'TRANSCRIPT_NOT_FOUND') return null
    throw error
  }
}

export const transcriptQuery = (videoId: string) =>
  queryOptions({ queryKey: ['transcripts', videoId], queryFn: () => findTranscript(videoId), staleTime: Infinity })

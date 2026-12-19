import { queryOptions } from '@tanstack/react-query'
import { request } from '@/api/client'
import { stableUrl } from '@/api/media-url'
import type { Clip, ClipAspect, ClipList } from '@/api/types'

const withStableUrl = (clip: Clip): Clip => ({ ...clip, url: clip.url && stableUrl(clip.url) })

export async function listClips(videoId: string): Promise<Clip[]> {
  const { items } = await request<ClipList>(`/videos/${videoId}/clips`)
  return items.map(withStableUrl).sort((a, b) => b.score - a.score || a.start_seconds - b.start_seconds)
}

export const suggestClips = async (videoId: string) =>
  (await request<ClipList>(`/videos/${videoId}/clips/suggest`, { method: 'POST' })).items

export const getClip = async (id: string) => withStableUrl(await request<Clip>(`/clips/${id}`))

export const renderClip = async (id: string, aspect: ClipAspect, force: boolean) =>
  withStableUrl(await request<Clip>(`/clips/${id}/render?aspect=${aspect}&force=${force}`, { method: 'POST' }))

export async function downloadClip(id: string) {
  // ask again: the link on screen may have expired
  const { download_url } = await request<Clip>(`/clips/${id}`)
  if (!download_url) return
  const link = document.createElement('a')
  link.href = download_url
  link.download = ''
  link.click()
}

export const clipsQuery = (videoId: string) =>
  queryOptions({ queryKey: ['clips', videoId], queryFn: () => listClips(videoId) })

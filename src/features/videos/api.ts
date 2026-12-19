import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { request, upload } from '@/api/client'
import { stableUrl } from '@/api/media-url'
import type { Video, VideoDeleted, VideoPage } from '@/api/types'

const PAGE_SIZE = 24

const withStableUrl = (video: Video): Video => ({ ...video, url: stableUrl(video.url) })

export async function listVideos(offset = 0): Promise<VideoPage> {
  const page = await request<VideoPage>(`/videos?limit=${PAGE_SIZE}&offset=${offset}`)
  return { ...page, items: page.items.map(withStableUrl) }
}

export const getVideo = async (id: string) => withStableUrl(await request<Video>(`/videos/${id}`))

export const importVideo = (url: string) => request<Video>('/videos/from-url', { method: 'POST', json: { url } })

export function uploadVideo(file: File, onProgress: (fraction: number) => void) {
  const form = new FormData()
  form.append('file', file)
  return upload<Video>('/videos/upload', form, onProgress)
}

export const deleteVideo = (id: string) => request<VideoDeleted>(`/videos/${id}`, { method: 'DELETE' })

export const videosQuery = infiniteQueryOptions({
  queryKey: ['videos', 'list'],
  queryFn: ({ pageParam }) => listVideos(pageParam),
  initialPageParam: 0,
  getNextPageParam: ({ offset, items, total }) => (offset + items.length < total ? offset + items.length : undefined),
})

export const videoQuery = (id: string) =>
  queryOptions({ queryKey: ['videos', 'detail', id], queryFn: () => getVideo(id) })

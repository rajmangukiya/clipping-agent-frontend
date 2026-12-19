import { useInfiniteQuery } from '@tanstack/react-query'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { JobRow } from '@/features/jobs/job-row'
import { useJobs } from '@/features/jobs/store'
import { AddVideo } from '@/features/videos/add-video'
import { videosQuery } from '@/features/videos/api'
import { VideoCard } from '@/features/videos/video-card'

const GRID = 'grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export function LibraryPage() {
  const jobs = useJobs()
  const { data, error, isPending, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery(videosQuery)
  const videos = data?.pages.flatMap((page) => page.items) ?? []

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-16 sm:px-6 md:pt-12">
      <title>Clipping Agent</title>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Turn a long video into short clips</h1>
      <div className="mt-6">
        <AddVideo />
      </div>

      {jobs.length > 0 && (
        <section className="mt-10" aria-label="Tasks">
          <h2 className="text-lg font-semibold">In progress</h2>
          <div className="mt-3 grid gap-2">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-lg font-semibold">Your videos</h2>
        {isPending ? (
          <div className={`mt-4 ${GRID}`} aria-busy="true" aria-label="Loading videos">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="aspect-video animate-pulse rounded-lg bg-card" />
            ))}
          </div>
        ) : error && !data ? (
          <Notice
            isError
            title="Your videos didn't load"
            action={
              <Button variant="secondary" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          >
            {error.message}
          </Notice>
        ) : videos.length === 0 ? (
          <Notice title="Nothing here yet">
            Add a video above. It gets transcribed, the best moments are picked for you, and you choose which ones to
            render.
          </Notice>
        ) : (
          <>
            <div className={`mt-4 ${GRID}`}>
              {videos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
            {hasNextPage && (
              <Button
                variant="secondary"
                className="mx-auto mt-10 flex"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {isFetchingNextPage ? 'Loading' : 'Show more'}
              </Button>
            )}
          </>
        )}
      </section>
    </main>
  )
}

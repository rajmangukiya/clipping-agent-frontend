import { useEffect } from 'react'
import { createBrowserRouter, Link, Outlet, RouterProvider, useMatch } from 'react-router'
import { Toaster } from 'sonner'
import { Notice } from '@/components/notice'
import { Button } from '@/components/ui/button'
import { setNavigator } from '@/features/jobs/runner'
import { isActive, useJobs } from '@/features/jobs/store'
import { plural } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LibraryPage } from '@/pages/library-page'
import { VideoPage } from '@/pages/video-page'

function Layout() {
  const active = useJobs().filter(isActive).length
  const inWorkspace = useMatch('/videos/:videoId')
  return (
    <div className={cn('flex min-h-dvh flex-col', inWorkspace && 'lg:h-dvh')}>
      <div className="border-b">
        <div className="mx-auto flex h-14 max-w-[100rem] items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-semibold">
            <img src="/favicon.svg" alt="" className="size-6" /> Clipping Agent
          </Link>
          {active > 0 && (
            <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <span className="size-2 animate-pulse rounded-full bg-primary" /> {plural(active, 'task')} running
            </Link>
          )}
        </div>
      </div>
      <Outlet />
    </div>
  )
}

function ErrorPage({ title }: { title: string }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
      <Notice
        title={title}
        action={
          <Button asChild variant="secondary">
            <a href="/">Back to your videos</a>
          </Button>
        }
      />
    </main>
  )
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage title="Something went wrong on this page" />,
    children: [
      { path: '/', element: <LibraryPage /> },
      { path: '/videos/:videoId', element: <VideoPage /> },
      { path: '*', element: <ErrorPage title="This page doesn't exist" /> },
    ],
  },
])

export function App() {
  useEffect(() => setNavigator((path) => void router.navigate(path)), [])
  return (
    <>
      <RouterProvider router={router} />
      <Toaster theme="dark" position="bottom-right" toastOptions={{
          style: {
            fontFamily: 'inherit',
            background: 'var(--popover)',
            borderColor: 'var(--input)',
            color: 'var(--popover-foreground)',
          },
        }} />
    </>
  )
}

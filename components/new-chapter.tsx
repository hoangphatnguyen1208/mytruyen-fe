'use client'

import { useEffect, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale/vi'
import { Loader } from 'lucide-react'

import { api } from '@/lib/api'
import type { LatestStory } from '@/types/api'

// The crawler looks for new chapters once a minute.
const REFRESH_MS = 60 * 1000

export function NewChapter() {
  const [stories, setStories] = useState<LatestStory[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let loadedAt = 0
    let stopped = false

    const load = async () => {
      clearTimeout(timer)
      loadedAt = Date.now()
      try {
        const latest = await api.book.latest()
        if (stopped) return
        setStories(latest)
        setFailed(false)
      } catch {
        // Keep showing the previous list, if there is one.
        if (!stopped) setFailed(true)
      }
      // The tab may have been hidden and shown again while this was loading.
      clearTimeout(timer)
      if (!stopped && !document.hidden) timer = setTimeout(load, REFRESH_MS)
    }

    // Nobody is looking at a hidden tab, so it waits until the reader returns.
    const onVisibilityChange = () => {
      clearTimeout(timer)
      if (document.hidden) return
      const wait = Math.max(0, loadedAt + REFRESH_MS - Date.now())
      timer = setTimeout(load, wait)
    }

    load()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  if (!stories) {
    return (
      <div className="flex h-full items-center justify-center py-6 text-muted-foreground">
        {failed ? (
          'Không tải được danh sách chương mới.'
        ) : (
          <Loader className="animate-spin" />
        )}
      </div>
    )
  }
  return (
    <div className="container mx-auto my-4">
      {stories.map((story) => (
        <div
          className="grid min-h-10 grid-cols-12 gap-2 px-2 hover:bg-muted"
          key={story.id}
        >
          <div className="col-span-1 flex items-center">
            <span className="truncate text-sm text-muted-foreground">
              {story.genre}
            </span>
          </div>
          <div className="col-span-6 flex items-center">
            <a
              href={`/truyen/${story.slug}`}
              className="truncate text-sm font-medium hover:text-primary"
            >
              {story.name}
            </a>
          </div>
          <div className="col-span-2 flex items-center">
            <span className="block w-full truncate text-sm text-muted-foreground">
              {story.author}
            </span>
          </div>
          <div className="col-span-2 flex items-center">
            <span className="truncate text-sm text-muted-foreground">
              Chương {story.chapter_count}
            </span>
          </div>
          <div className="col-span-1 flex items-center">
            <span className="truncate text-sm text-muted-foreground">
              {formatDistanceToNow(new Date(story.new_chap_at), {
                addSuffix: true,
                locale: vi,
              })}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

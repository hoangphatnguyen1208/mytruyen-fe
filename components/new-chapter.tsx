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
    <div className="divide-y rounded-lg border md:divide-y-0">
      {stories.map((story) => (
        // Two lines on phones, one row of columns from md up.
        <div
          key={story.id}
          className="flex flex-wrap gap-x-3 px-3 py-2 text-sm text-muted-foreground hover:bg-muted md:grid md:grid-cols-12 md:items-center"
        >
          <span className="hidden truncate md:col-span-2 md:block">
            {story.genre}
          </span>
          <a
            href={`/truyen/${story.slug}`}
            className="w-full truncate font-medium text-foreground hover:text-primary md:col-span-4 md:w-auto"
          >
            {story.name}
          </a>
          <span className="hidden truncate md:col-span-2 md:block">
            {story.author}
          </span>
          <span className="md:col-span-2">Chương {story.chapter_count}</span>
          <span className="ml-auto md:col-span-2 md:ml-0 md:text-right">
            {formatDistanceToNow(new Date(story.new_chap_at), {
              addSuffix: true,
              locale: vi,
            })}
          </span>
        </div>
      ))}
    </div>
  )
}

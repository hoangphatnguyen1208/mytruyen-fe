'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Search } from 'lucide-react'

import { StoryCardHorizontal } from '@/components/story-card-horizontal'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import type { Story } from '@/types/api'

const PAGE_SIZE = 20

/** Stories for one query, loaded page by page. Give it a new key for a new query. */
export function StoryResults({
  query,
  by,
  onNoMatch,
}: {
  query: string
  by: 'title' | 'meaning'
  onNoMatch?: () => void
}) {
  const [stories, setStories] = useState<Story[]>([])
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const mounted = useRef(false)

  const load = useCallback(
    async (next: number) => {
      setState('loading')
      try {
        const result = await api.search.books(by, query, next, PAGE_SIZE)
        if (!mounted.current) return
        setStories((shown) =>
          next === 1 ? result.data : [...shown, ...result.data],
        )
        setPage(next)
        setPages(result.pagination.total_pages)
        setState('ready')
      } catch {
        if (mounted.current) setState('failed')
      }
    },
    [by, query],
  )

  useEffect(() => {
    mounted.current = true
    load(1)
    return () => {
      mounted.current = false
    }
  }, [load])

  if (state === 'loading' && !stories.length) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <CardContent className="p-4">
              <Skeleton className="mb-2 h-6 w-3/4" />
              <Skeleton className="mb-4 h-4 w-1/2" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (state === 'ready' && !stories.length) {
    return (
      <div className="py-12 text-center">
        <Search className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
        <p className="text-xl text-muted-foreground">
          {by === 'title'
            ? 'Không có truyện nào có tên này'
            : 'Không tìm thấy truyện phù hợp'}
        </p>
        {onNoMatch && (
          <Button className="mt-4" onClick={onNoMatch}>
            Tìm theo nội dung
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {stories.map((story) => (
          <StoryCardHorizontal key={story.id} story={story} />
        ))}
      </div>
      <div className="mt-6 text-center">
        {state === 'failed' && (
          <p className="mb-3 text-muted-foreground">
            Không tải được kết quả. Vui lòng thử lại.
          </p>
        )}
        {(state === 'failed' || page < pages) && (
          <Button
            variant="outline"
            disabled={state === 'loading'}
            onClick={() => load(page + 1)}
          >
            {state === 'loading' && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {state === 'failed' ? 'Thử lại' : 'Xem thêm'}
          </Button>
        )}
      </div>
    </>
  )
}

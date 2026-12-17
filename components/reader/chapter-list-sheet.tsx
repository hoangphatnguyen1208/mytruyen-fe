'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { ChapterListPage, Story } from '@/types/api'

import { ChapterLink } from './chapter-link'
import { shortChapterName } from './reader-utils'

const PAGE_SIZE = 50

type ListState =
  | { status: 'loading' }
  | { status: 'ready'; data: ChapterListPage }
  | { status: 'error' }

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  story: Story
  slug: string
  currentIndex: number
  onNavigate: (index: number) => void
}

function pageOf(index: number): number {
  return Math.max(1, Math.ceil(index / PAGE_SIZE))
}

/** The table of contents, opened from the reader; it loads only the page it shows. */
export function ChapterListSheet({
  open,
  onOpenChange,
  story,
  slug,
  currentIndex,
  onNavigate,
}: Props) {
  const [page, setPage] = useState(() => pageOf(currentIndex))
  const [state, setState] = useState<ListState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [jumpValue, setJumpValue] = useState('')
  const currentItem = useRef<HTMLAnchorElement>(null)
  const content = useRef<HTMLDivElement>(null)

  // Each time it opens, start at the page holding the chapter being read.
  useEffect(() => {
    if (open) {
      setPage(pageOf(currentIndex))
      setJumpValue('')
    }
  }, [open, currentIndex])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setState({ status: 'loading' })
    api.chapter
      .list(story.id, { page, limit: PAGE_SIZE, signal: controller.signal })
      .then((data) => setState({ status: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' })
      })
    return () => controller.abort()
  }, [open, page, story.id, attempt])

  useEffect(() => {
    if (state.status === 'ready') {
      currentItem.current?.scrollIntoView({ block: 'center' })
    }
  }, [state])

  const total =
    (state.status === 'ready' && state.data.total) || story.chapter_count || 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const firstOnPage = (page - 1) * PAGE_SIZE + 1
  const lastOnPage = Math.min(page * PAGE_SIZE, total)

  const select = (index: number) => {
    onOpenChange(false)
    onNavigate(index)
  }

  const jump = (event: FormEvent) => {
    event.preventDefault()
    const target = Number(jumpValue)
    if (!Number.isSafeInteger(target) || target < 1) return
    select(total > 0 ? Math.min(target, total) : target)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        ref={content}
        side="left"
        className="flex w-[88vw] max-w-sm flex-col gap-0 p-0 focus:outline-none"
        // Focusing the number box on open would pop up the keyboard on phones.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          content.current?.focus()
        }}
      >
        <SheetHeader className="space-y-1 border-b px-4 pb-4 pt-5 text-left">
          <SheetTitle className="pr-8">Mục lục</SheetTitle>
          <SheetDescription className="flex gap-1 pr-8">
            <span className="truncate">{story.name}</span>
            {total > 0 && (
              <span className="shrink-0">
                · {total.toLocaleString('vi-VN')} chương
              </span>
            )}
          </SheetDescription>
          <form onSubmit={jump} className="flex gap-2 pt-2">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={total || undefined}
              value={jumpValue}
              onChange={(event) => setJumpValue(event.target.value)}
              placeholder="Đến chương số…"
              aria-label="Số chương muốn đến"
              className="h-9"
            />
            <Button type="submit" size="sm" variant="secondary" disabled={!jumpValue}>
              Đi
            </Button>
          </form>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {state.status === 'loading' && (
            <ul aria-hidden className="space-y-1">
              {Array.from({ length: 12 }).map((_, i) => (
                <li key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="h-3 w-8 animate-pulse rounded bg-muted" />
                  <span
                    className="h-3 animate-pulse rounded bg-muted"
                    style={{ width: `${55 + ((i * 17) % 35)}%` }}
                  />
                </li>
              ))}
            </ul>
          )}

          {state.status === 'error' && (
            <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
              <p>Không tải được mục lục.</p>
              <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                <RefreshCw />
                Thử lại
              </Button>
            </div>
          )}

          {state.status === 'ready' &&
            (state.data.chapters.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                Chưa có chương nào.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {state.data.chapters.map((chapter) => {
                  const isCurrent = chapter.index === currentIndex
                  return (
                    <li key={chapter.id}>
                      <ChapterLink
                        ref={isCurrent ? currentItem : undefined}
                        slug={slug}
                        index={chapter.index}
                        onNavigate={select}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={cn(
                          'flex items-baseline gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isCurrent && 'bg-accent font-medium text-primary',
                        )}
                      >
                        <span className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                          {chapter.index}
                        </span>
                        <span className="line-clamp-2">
                          {shortChapterName(chapter.index, chapter.name)}
                        </span>
                      </ChapterLink>
                    </li>
                  )
                })}
              </ul>
            ))}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2 border-t px-2 py-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Trang trước"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft />
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground">
              Chương {firstOnPage.toLocaleString('vi-VN')}–
              {lastOnPage.toLocaleString('vi-VN')}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Trang sau"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

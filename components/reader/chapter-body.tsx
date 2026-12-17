'use client'

import { forwardRef, type MouseEventHandler, type ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookX,
  Clock,
  List,
  Lock,
  RefreshCw,
  X,
} from 'lucide-react'

import Link from '@/components/link'
import { Button } from '@/components/ui/button'

import { ChapterLink } from './chapter-link'
import { readingMinutes } from './reader-utils'
import type { ChapterView } from './use-chapter'

interface BodyProps {
  view: ChapterView
  title: string
  storyName: string
  storyHref: string
  onRetry: () => void
  onClick?: MouseEventHandler<HTMLElement>
}

/** The chapter heading and text, or what to show instead while it can't be read. */
export const ChapterBody = forwardRef<HTMLElement, BodyProps>(
  function ChapterBody(
    { view, title, storyName, storyHref, onRetry, onClick },
    ref,
  ) {
    const chapter = view.status === 'ready' ? view.chapter : null

    return (
      <article
        ref={ref}
        onClick={onClick}
        className="reader-column reader-article mx-auto px-5 pt-20 sm:px-8 sm:pt-24"
      >
        <header className="mb-8 text-center sm:mb-10">
          <Link
            href={storyHref}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            {storyName}
          </Link>
          <h1 className="reader-font mt-2 text-balance text-[1.4em] font-bold leading-snug">
            {title}
          </h1>
          {chapter && chapter.wordCount > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              {chapter.wordCount.toLocaleString('vi-VN')} chữ · khoảng{' '}
              {readingMinutes(chapter.wordCount)} phút đọc
            </p>
          )}
        </header>

        {view.status === 'loading' && <ChapterSkeleton />}

        {view.status === 'error' && (
          <ChapterNotice
            icon={<AlertTriangle />}
            title="Không tải được chương"
            message={view.message}
            action={
              <Button variant="outline" onClick={onRetry}>
                <RefreshCw />
                Thử lại
              </Button>
            }
          />
        )}

        {view.status === 'missing' && (
          <ChapterNotice
            icon={<BookX />}
            title="Không tìm thấy chương này"
            message="Chương có thể đã bị gỡ hoặc chưa được đăng."
          />
        )}

        {chapter && chapter.paragraphs.length > 0 && (
          <div className="reader-font reader-text">
            {chapter.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        )}

        {chapter && chapter.paragraphs.length === 0 && (
          chapter.isLocked ? (
            <ChapterNotice
              icon={<Lock />}
              title="Chương đang bị khóa"
              message={
                chapter.unlockPrice > 0
                  ? `Chương này bị khóa ở nguồn (giá mở khóa ${chapter.unlockPrice.toLocaleString('vi-VN')}) nên chưa hiển thị được.`
                  : 'Chương này bị khóa ở nguồn nên chưa hiển thị được.'
              }
            />
          ) : (
            <ChapterNotice
              icon={<Clock />}
              title="Nội dung đang được cập nhật"
              message="Hãy quay lại sau ít phút."
            />
          )
        )}
      </article>
    )
  },
)

function ChapterSkeleton() {
  return (
    <div role="status" className="space-y-[1em]">
      <span className="sr-only">Đang tải chương…</span>
      {[62, 48, 75, 54].map((lastLine, block) => (
        <div key={block} aria-hidden className="space-y-[0.6em]">
          {[100, 100, 100, lastLine].map((width, line) => (
            <div
              key={line}
              className="h-[0.8em] animate-pulse rounded bg-muted"
              style={{ width: `${width}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function ChapterNotice({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode
  title: string
  message: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-10 text-center [&>svg]:size-7 [&>svg]:text-muted-foreground">
      {icon}
      <p className="text-base font-semibold">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      {action}
    </div>
  )
}

/** What to do at the end of a chapter: the next one first, then the other ways out. */
export function ChapterEndNav({
  slug,
  index,
  prevIndex,
  nextIndex,
  onNavigate,
  onOpenToc,
  storyHref,
}: {
  slug: string
  index: number
  prevIndex: number | null
  nextIndex: number | null
  onNavigate: (index: number) => void
  onOpenToc: () => void
  storyHref: string
}) {
  return (
    <nav
      aria-label="Chuyển chương"
      className="reader-column mx-auto mt-12 px-5 pb-28 sm:px-8 md:pb-20"
    >
      <div className="mb-6 flex items-center gap-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        Hết chương {index}
        <span className="h-px flex-1 bg-border" />
      </div>

      {nextIndex !== null ? (
        <Button asChild size="lg" className="h-14 w-full text-base">
          <ChapterLink slug={slug} index={nextIndex} onNavigate={onNavigate}>
            Đọc tiếp chương {nextIndex}
            <ArrowRight />
          </ChapterLink>
        </Button>
      ) : (
        <div className="rounded-xl border bg-card px-5 py-6 text-center">
          <p className="font-medium">Bạn đã đọc tới chương mới nhất</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Chương mới sẽ hiện ở đây khi được đăng.
          </p>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        {prevIndex !== null ? (
          <Button asChild variant="outline" className="h-11">
            <ChapterLink slug={slug} index={prevIndex} onNavigate={onNavigate}>
              <ArrowLeft />
              Chương trước
            </ChapterLink>
          </Button>
        ) : (
          <Button variant="outline" className="h-11" disabled>
            <ArrowLeft />
            Chương trước
          </Button>
        )}
        <Button variant="outline" className="h-11" onClick={onOpenToc}>
          <List />
          Mục lục
        </Button>
      </div>

      <p className="mt-8 text-center">
        <Link
          href={storyHref}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Về trang giới thiệu truyện
        </Link>
      </p>
    </nav>
  )
}

/** Says the reader was taken back to where they stopped, with a way to start over. */
export function ResumeNotice({
  percent,
  onRestart,
  onDismiss,
}: {
  percent: number
  onRestart: () => void
  onDismiss: () => void
}) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-6"
    >
      <div className="pointer-events-auto flex items-center gap-1 whitespace-nowrap rounded-full border bg-popover py-1 pl-4 pr-1 text-sm text-popover-foreground shadow-lg animate-in fade-in-0 slide-in-from-bottom-2">
        <span>Đọc tiếp từ {percent}%</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 rounded-full px-3 text-primary hover:text-primary"
          onClick={onRestart}
        >
          Đọc từ đầu
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          aria-label="Đóng"
          onClick={onDismiss}
        >
          <X />
        </Button>
      </div>
    </div>
  )
}

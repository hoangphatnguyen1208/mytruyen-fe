'use client'

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { vi } from 'date-fns/locale'
import {
  BookOpen,
  Calendar,
  Clock,
  History,
  List,
  PenLine,
  RefreshCw,
  Star,
  User,
} from 'lucide-react'

import { ChaptersList } from '@/components/chapters-list'
import { HashTarget } from '@/components/hash-target'
import Link from '@/components/link'
import { ShareButton } from '@/components/share-button'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Story } from '@/types/api'

const SCAN_TIME_FMT = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Asia/Ho_Chi_Minh',
})

function formatScanTimestamp(iso?: string | null): string | null {
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {}
  for (const part of SCAN_TIME_FMT.formatToParts(parsed)) {
    parts[part.type] = part.value
  }
  const { hour, minute, second, day, month, year } = parts
  if (!hour || !minute || !second || !day || !month || !year) return null
  return `${hour}:${minute}:${second} ${day}/${month}/${year}`
}

function formatCooldown(seconds: number): string {
  if (seconds >= 60) {
    return `${Math.ceil(seconds / 60)} phút`
  }
  return `${Math.max(1, seconds)} giây`
}

export function StoryDetail({ story }: { story: Story }) {
  const { toast } = useToast()

  const [chapterCount, setChapterCount] = useState(story.chapter_count)
  const [latestChapterIndex, setLatestChapterIndex] = useState<number>(
    story.chapter_count,
  )
  const [statusName, setStatusName] = useState(story.status?.name ?? '')
  const [newChapAt, setNewChapAt] = useState(story.new_chap_at)
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(
    story.last_checked_at ?? story.updated_at ?? null,
  )
  const [isChecking, setIsChecking] = useState(false)
  const [statusNote, setStatusNote] = useState<string | null>(null)
  const [chaptersVersion, setChaptersVersion] = useState(0)

  const genre = story.genres?.[0]
  const rating = Number(story.average_rating)
  const synopsis = story.synopsis?.split('\n').filter((line) => line.trim())
  const lastScanned = formatScanTimestamp(lastCheckedAt)
  const newChapDate = newChapAt ? new Date(newChapAt) : null
  const hasValidNewChap = Boolean(newChapDate && !Number.isNaN(newChapDate.getTime()))

  const handleCheckUpdate = async () => {
    if (isChecking) return
    setIsChecking(true)
    setStatusNote(null)

    try {
      const result = await api.book.checkUpdate(story.id, story.slug)
      setChapterCount(result.chapter_count)
      if (result.latest_chapter_index && result.latest_chapter_index > 0) {
        setLatestChapterIndex(result.latest_chapter_index)
      } else {
        setLatestChapterIndex(result.chapter_count)
      }
      if (result.status_name) {
        setStatusName(result.status_name)
      }
      if (result.new_chap_at) {
        setNewChapAt(result.new_chap_at)
      }
      if (result.last_checked_at) {
        setLastCheckedAt(result.last_checked_at)
      }

      if (result.status === 'updated' && result.added_chapters > 0) {
        setChaptersVersion((v) => v + 1)
        const note = `Đã cập nhật thêm ${result.added_chapters} chương mới (tổng ${result.chapter_count} chương).`
        setStatusNote(note)
        toast({
          title: `Đã thêm ${result.added_chapters} chương mới`,
          description: `Hiện có ${result.chapter_count} chương.`,
        })
      } else if (result.status === 'cooldown') {
        const waitText = formatCooldown(result.retry_after_seconds)
        const note = `Truyện vừa được kiểm tra gần đây, vui lòng thử lại sau ${waitText}.`
        setStatusNote(note)
        toast({
          title: 'Truyện vừa được kiểm tra',
          description: `Vui lòng thử lại sau ${waitText}.`,
        })
      } else if (result.status === 'not_found_on_source') {
        const note = 'Không tìm thấy truyện này trên nguồn gốc.'
        setStatusNote(note)
        toast({
          title: 'Không tìm thấy trên nguồn gốc',
          description: 'Truyện có thể đã bị gỡ khỏi nguồn gốc.',
        })
      } else {
        const note = `Truyện đã ở bản mới nhất (${result.chapter_count} chương).`
        setStatusNote(note)
        toast({
          title: 'Truyện đã ở bản mới nhất',
          description: `Hiện có ${result.chapter_count} chương.`,
        })
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Không thể kiểm tra cập nhật lúc này. Vui lòng thử lại sau.'
      setStatusNote(message)
      toast({
        title: 'Kiểm tra cập nhật thất bại',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-8 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-6 md:grid-cols-[12rem_1fr] md:gap-x-6">
        <img
          src={story.poster[300] || '/placeholder.svg'}
          alt={story.name}
          className="aspect-[3/4] w-full rounded-lg object-cover shadow-md md:row-span-2"
        />

        <div className="min-w-0">
          <h1 className="mb-1 text-2xl font-bold md:mb-2 md:text-3xl">
            {story.name}
          </h1>
          <p className="mb-3 text-muted-foreground md:mb-4">
            Tác giả: {story.author?.name}
          </p>

          <div className="grid gap-2 text-sm sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            <div className="flex items-center">
              <BookOpen className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
              <span>{chapterCount} chương</span>
            </div>
            <div className="flex items-center">
              <PenLine className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
              <span>{statusName}</span>
            </div>
            {genre && (
              <div className="flex items-center">
                <List className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <Link
                  href={`/category/${genre.slug}`}
                  className="hover:text-primary hover:underline"
                >
                  {genre.name}
                </Link>
              </div>
            )}
            {hasValidNewChap && newChapDate && (
              <div className="flex items-center">
                <Clock className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>
                  Cập nhật{' '}
                  {formatDistanceToNow(newChapDate, {
                    addSuffix: true,
                    locale: vi,
                  })}
                </span>
              </div>
            )}
            {lastScanned && (
              <div
                className="flex items-center"
                title={`Quét lần cuối lúc ${lastScanned} (GMT+7)`}
              >
                <History className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span className="tabular-nums">Quét lần cuối: {lastScanned}</span>
              </div>
            )}
            {/* Zero means nobody has counted or rated yet, which says nothing to a reader. */}
            {rating > 0 && (
              <div className="flex items-center">
                <Star className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>
                  {rating.toFixed(1)} ({story.review_count} đánh giá)
                </span>
              </div>
            )}
            {story.view_count > 0 && (
              <div className="flex items-center">
                <User className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>{story.view_count} lượt đọc</span>
              </div>
            )}
            {story.chapter_per_week > 0 && (
              <div className="flex items-center">
                <Calendar className="mr-2 h-4 w-4 flex-none text-muted-foreground" />
                <span>{story.chapter_per_week} chương/tuần</span>
              </div>
            )}
          </div>
        </div>

        <div className="col-span-2 min-w-0 md:col-span-1 md:col-start-2">
          <div className="mb-3 flex flex-wrap gap-3">
            {chapterCount > 0 && (
              <>
                <Button asChild>
                  <Link href={`/truyen/${story.slug}/chuong/1`}>
                    Đọc từ đầu
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link
                    href={`/truyen/${story.slug}/chuong/${latestChapterIndex || chapterCount}`}
                  >
                    Chương mới nhất
                  </Link>
                </Button>
              </>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleCheckUpdate}
              disabled={isChecking}
            >
              <RefreshCw
                className={cn('mr-2 h-4 w-4', isChecking && 'animate-spin')}
              />
              {isChecking ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật'}
            </Button>
            <ShareButton title={story.name} />
          </div>

          {statusNote && (
            <p
              role="status"
              aria-live="polite"
              className="mb-4 text-sm text-muted-foreground"
            >
              {statusNote}
            </p>
          )}

          {synopsis?.length > 0 && (
            <div className={cn('max-w-3xl space-y-2', !statusNote && 'mt-3')}>
              <h2 className="font-semibold">Giới thiệu</h2>
              {synopsis.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chapter pages link here. The height lets the page scroll this far before the list
          has loaded, and the margin keeps the heading below the sticky header. */}
      <HashTarget
        id="danh-sach-chuong"
        className="min-h-[60vh] scroll-mt-40"
      >
        <h2 className="mb-4 flex items-center text-xl font-semibold">
          <List className="mr-2 h-5 w-5 text-primary" />
          Danh sách chương
        </h2>
        <ChaptersList
          story={{ id: story.id, slug: story.slug, chapter_count: chapterCount }}
          refreshVersion={chaptersVersion}
        />
      </HashTarget>
    </div>
  )
}

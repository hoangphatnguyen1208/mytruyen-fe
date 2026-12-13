'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

import { StoryCardHorizontal } from '@/components/story-card-horizontal'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import type { Genre, PaginatedResponse, Story } from '@/types/api'

const PAGE_SIZE = 20
const ANY = 'all'

const SORTS = [
  { value: '-new_chap_at', label: 'Mới cập nhật' },
  { value: '-created_at', label: 'Mới đăng' },
  { value: '-rating', label: 'Đánh giá cao' },
  { value: '-comment_count', label: 'Nhiều bình luận' },
  { value: '-bookmark_count', label: 'Nhiều người lưu' },
  { value: '-chapter_count', label: 'Nhiều chương' },
  { value: 'chapter_count', label: 'Ít chương' },
]
const STATUSES = [
  { value: '1', label: 'Còn tiếp' },
  { value: '2', label: 'Hoàn thành' },
  { value: '3', label: 'Tạm dừng' },
]
const READERS = [
  { value: '1', label: 'Truyện nam' },
  { value: '2', label: 'Truyện nữ' },
]
const LENGTHS = [
  { value: '0-299', label: 'Dưới 300 chương' },
  { value: '300-999', label: '300 - 999 chương' },
  { value: '1000-', label: 'Từ 1.000 chương' },
]

type Option = { value: string; label: string }

export interface StoryBrowserProps {
  /** Filters fixed by the page, such as the genre of a genre page. They are not shown. */
  fixed?: { genre?: string; status?: string }
  defaultSort?: string
}

/** Story list with filters, sorting and pages, all kept in the URL. */
export function StoryBrowser(props: StoryBrowserProps) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Browser {...props} />
    </Suspense>
  )
}

function Browser({
  fixed = {},
  defaultSort = '-new_chap_at',
}: StoryBrowserProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [genres, setGenres] = useState<Genre[]>([])
  const [result, setResult] = useState<PaginatedResponse<Story> | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)

  // Values come from the address bar, so unknown ones are ignored.
  const read = (name: string, options: Option[]) => {
    const value = searchParams.get(name)
    return options.some((option) => option.value === value) ? value! : ANY
  }
  const sort = read('sort', SORTS)
  const status = fixed.status ?? read('status', STATUSES)
  const reader = read('sex', READERS)
  const length = read('chapters', LENGTHS)
  const genre = fixed.genre ?? searchParams.get('genre') ?? ANY
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1)

  const [min, max] = length === ANY ? ['', ''] : length.split('-')
  const request = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
    sort: sort === ANY ? defaultSort : sort,
  })
  if (status !== ANY) request.set('status', status)
  if (reader !== ANY) request.set('sex', reader)
  if (genre !== ANY) request.set('genre', genre)
  if (min) request.set('min_chapters', min)
  if (max) request.set('max_chapters', max)
  const query = request.toString()

  useEffect(() => {
    if (fixed.genre) return
    api.genre
      .list()
      .then(setGenres)
      .catch(() => {})
  }, [fixed.genre])

  useEffect(() => {
    let current = true
    setState('loading')
    api.book
      .browse(query)
      .then((data) => {
        if (!current) return
        setResult(data)
        setState('ready')
      })
      .catch(() => current && setState('failed'))
    return () => {
      current = false
    }
  }, [query, attempt])

  const update = (name: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value === ANY || (name === 'page' && value === '1')) next.delete(name)
    else next.set(name, value)
    // Page 7 of the old list means nothing in the new one.
    if (name !== 'page') next.delete('page')
    const text = next.toString()
    router.push(text ? `${pathname}?${text}` : pathname, {
      scroll: name === 'page',
    })
  }

  const filtered =
    reader !== ANY ||
    length !== ANY ||
    (!fixed.status && status !== ANY) ||
    (!fixed.genre && genre !== ANY)
  const clear = () =>
    router.push(sort === ANY ? pathname : `${pathname}?sort=${sort}`, {
      scroll: false,
    })

  const total = result?.pagination.total_items ?? 0
  const pages = result?.pagination.total_pages ?? 0

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {!fixed.genre && (
          <Filter
            label="Thể loại"
            any="Mọi thể loại"
            value={genre}
            options={genres.map(({ slug, name }) => ({
              value: slug,
              label: name,
            }))}
            onChange={(value) => update('genre', value)}
          />
        )}
        {!fixed.status && (
          <Filter
            label="Tình trạng"
            any="Mọi tình trạng"
            value={status}
            options={STATUSES}
            onChange={(value) => update('status', value)}
          />
        )}
        <Filter
          label="Đối tượng"
          any="Nam và nữ"
          value={reader}
          options={READERS}
          onChange={(value) => update('sex', value)}
        />
        <Filter
          label="Số chương"
          any="Mọi độ dài"
          value={length}
          options={LENGTHS}
          onChange={(value) => update('chapters', value)}
        />
        <Filter
          label="Sắp xếp"
          value={sort === ANY ? defaultSort : sort}
          options={SORTS}
          onChange={(value) =>
            update('sort', value === defaultSort ? ANY : value)
          }
        />
        {filtered && (
          <Button variant="ghost" size="sm" onClick={clear}>
            <X className="mr-1 h-4 w-4" />
            Xóa bộ lọc
          </Button>
        )}
      </div>

      <p
        className="mb-4 h-5 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {state === 'ready' && `${total.toLocaleString('vi-VN')} truyện`}
      </p>

      {state === 'loading' ? (
        <ListSkeleton />
      ) : state === 'failed' ? (
        <Message text="Không tải được danh sách truyện.">
          <Button onClick={() => setAttempt(attempt + 1)}>Thử lại</Button>
        </Message>
      ) : !result?.data.length ? (
        <Message
          text={
            total
              ? 'Trang này không có truyện nào.'
              : 'Không có truyện nào phù hợp với bộ lọc.'
          }
        >
          {total ? (
            <Button onClick={() => update('page', '1')}>Về trang đầu</Button>
          ) : (
            filtered && <Button onClick={clear}>Xóa bộ lọc</Button>
          )}
        </Message>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {result.data.map((story) => (
              <StoryCardHorizontal key={story.id} story={story} />
            ))}
          </div>
          {pages > 1 && (
            <nav
              aria-label="Phân trang"
              className="mt-6 flex flex-wrap items-center justify-center gap-1"
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label="Trang trước"
                disabled={page === 1}
                onClick={() => update('page', String(page - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {pageNumbers(page, pages).map((number, index) =>
                number ? (
                  <Button
                    key={number}
                    variant={number === page ? 'outline' : 'ghost'}
                    className="px-3"
                    aria-current={number === page ? 'page' : undefined}
                    onClick={() => update('page', String(number))}
                  >
                    {number.toLocaleString('vi-VN')}
                  </Button>
                ) : (
                  <span key={`gap-${index}`} className="px-1">
                    …
                  </span>
                ),
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Trang sau"
                disabled={page >= pages}
                onClick={() => update('page', String(page + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  )
}

/** First, last and nearby pages. 0 marks a gap. */
function pageNumbers(page: number, pages: number) {
  const shown = [1, page - 1, page, page + 1, pages].filter(
    (number, index, all) =>
      number >= 1 && number <= pages && all.indexOf(number) === index,
  )
  return shown.flatMap((number, index) =>
    index && number - shown[index - 1] > 1 ? [0, number] : [number],
  )
}

function Filter({
  label,
  any,
  value,
  options,
  onChange,
}: {
  label: string
  any?: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className="w-[calc(50%-0.375rem)] sm:w-[180px]"
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {any && <SelectItem value={ANY}>{any}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Message({
  text,
  children,
}: {
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border py-12 text-center">
      <p className="mb-4 text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {[...Array(6)].map((_, index) => (
        <Skeleton key={index} className="h-40 w-full" />
      ))}
    </div>
  )
}

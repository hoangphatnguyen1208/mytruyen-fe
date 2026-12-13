'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { BookOpen, ExternalLink, Loader2, Sparkles } from 'lucide-react'

import Link from '@/components/link'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import type { AiSearchResult, AiStoryMatch } from '@/types/api'

const EMPTY_MESSAGE = {
  off_topic: 'AI chỉ hỗ trợ tìm truyện. Hãy thử mô tả một truyện bạn nhớ.',
  insufficient:
    'AI chưa tìm được truyện phù hợp. Hãy thêm tên nhân vật, thể loại hoặc một tình tiết bạn nhớ.',
}

function siteName(url: string) {
  return new URL(url).hostname.replace(/^www\./, '')
}

function StoryLinks({
  title,
  stories,
}: {
  title: string
  stories: AiStoryMatch[]
}) {
  if (!stories.length) return null
  return (
    <section>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {stories.map((story) => (
          <Link
            key={story.slug}
            href={`/truyen/${story.slug}`}
            className="flex gap-3 rounded-lg border p-3 transition-colors hover:border-primary"
          >
            <Image
              src={story.poster?.['300'] || '/placeholder.svg'}
              alt=""
              width={48}
              height={64}
              className="h-16 w-12 flex-none rounded object-cover"
            />
            <span className="min-w-0">
              <span className="line-clamp-2 font-medium">{story.name}</span>
              <span className="line-clamp-1 text-sm text-muted-foreground">
                {story.author}
              </span>
              <span className="flex items-center text-xs text-muted-foreground">
                <BookOpen className="mr-1 h-3 w-3" />
                {story.chapter_count} chương
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Answer({ result }: { result: AiSearchResult }) {
  if (!result.claims.length) {
    return (
      <p>
        {result.status === 'off_topic'
          ? EMPTY_MESSAGE.off_topic
          : EMPTY_MESSAGE.insufficient}
      </p>
    )
  }
  const stories = result.stories ?? []
  return (
    <div className="space-y-6">
      <ul className="space-y-4">
        {result.claims.map((claim) => (
          <li key={claim.text}>
            <p>{claim.text}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>Nguồn:</span>
              {claim.sources.map((source) => (
                <a
                  key={source.url}
                  href={source.url}
                  title={source.title}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center text-primary hover:underline"
                >
                  {siteName(source.url)}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <StoryLinks
        title="Xem trên MyTruyen"
        stories={stories.filter((story) => story.exact)}
      />
      <StoryLinks
        title="Truyện có tên liên quan trên MyTruyen"
        stories={stories.filter((story) => !story.exact)}
      />
      {result.missing.length > 0 && (
        <section className="text-sm text-muted-foreground">
          <h3 className="mb-1 font-semibold">Chưa xác nhận được</h3>
          <ul className="list-disc space-y-1 pl-5">
            {result.missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Asks the AI only when the reader clicks, because each question uses a limited quota. */
export function AiSearch({ query }: { query: string }) {
  const [result, setResult] = useState<AiSearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  const ask = async () => {
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setFailed(false)
    setResult(null)
    try {
      const answer = await api.search.ai(query, controller.signal)
      if (!controller.signal.aborted) setResult(answer)
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (request.current === controller) setLoading(false)
    }
  }

  const cancel = () => {
    request.current?.abort()
    request.current = null
    setLoading(false)
  }

  const unanswered = result && !result.claims.length

  return (
    <div className="rounded-lg border bg-card p-4 sm:p-6">
      <div aria-live="polite">
        {loading && (
          <p className="flex items-center">
            <Loader2 className="mr-2 h-5 w-5 flex-none animate-spin text-primary" />
            Đang tìm và đối chiếu nguồn. Việc này có thể mất tới 40 giây.
          </p>
        )}
        {failed && (
          <p>
            AI Search đang bận hoặc đã hết lượt. Bạn có thể thử lại sau, hoặc
            xem kết quả ở tab Tất cả.
          </p>
        )}
        {result && <Answer result={result} />}
        {!loading && !failed && !result && (
          <p>
            Không nhớ tên truyện? AI sẽ tìm trên web theo mô tả của bạn và trả
            lời kèm nguồn.
          </p>
        )}
      </div>

      {loading ? (
        <Button variant="outline" className="mt-4" onClick={cancel}>
          Hủy
        </Button>
      ) : (
        (!result || (unanswered && result.status !== 'off_topic')) && (
          <Button className="mt-4" onClick={ask}>
            <Sparkles className="mr-2 h-4 w-4" />
            {failed || result ? 'Thử lại' : 'Hỏi AI'}
          </Button>
        )
      )}
      {result && result.claims.length > 0 && (
        <p className="mt-6 text-xs text-muted-foreground">
          Câu trả lời do AI tổng hợp và có thể sai. Hãy xem nguồn để kiểm tra.
        </p>
      )}
    </div>
  )
}

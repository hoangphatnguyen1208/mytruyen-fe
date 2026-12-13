'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { BookOpen, ExternalLink, Loader2, Sparkles } from 'lucide-react'

import Link from '@/components/link'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import type { AiSearchResult, AiStoryMatch } from '@/types/api'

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
      <p className="text-muted-foreground">
        {result.status === 'off_topic'
          ? 'AI chỉ hỗ trợ tìm truyện.'
          : 'AI chưa tìm được truyện khớp chắc chắn. Hãy thêm tên nhân vật hoặc một tình tiết bạn nhớ.'}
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

/** A short answer from the web, shown above the stories found by meaning. */
export function AiSummary({ query }: { query: string }) {
  const [result, setResult] = useState<AiSearchResult | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setFailed(false)
    api.search.ai(query, controller.signal).then(setResult, () => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [query, attempt])

  return (
    <section className="mb-6 rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="mb-3 flex items-center font-semibold">
        <Sparkles className="mr-2 h-5 w-5 text-primary" />
        Tóm tắt bằng AI
      </h2>
      <div aria-live="polite">
        {result ? (
          <Answer result={result} />
        ) : failed ? (
          <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
            <p>AI đang bận hoặc đã hết lượt. Bạn vẫn xem được kết quả bên dưới.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAttempt(attempt + 1)}
            >
              Thử lại
            </Button>
          </div>
        ) : (
          <p className="flex items-center text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 flex-none animate-spin" />
            Đang tìm và đối chiếu nguồn trên web...
          </p>
        )}
      </div>
      {result && result.claims.length > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          Câu trả lời do AI tổng hợp và có thể sai. Hãy xem nguồn để kiểm tra.
        </p>
      )}
    </section>
  )
}

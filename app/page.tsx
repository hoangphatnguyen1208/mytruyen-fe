import type { Metadata } from 'next'
import { Clock, Sparkles, Star } from 'lucide-react'

import { NewChapter } from '@/components/new-chapter'
import { ReadingHistory } from '@/components/reading-history'
import { Section } from '@/components/section'
import { SlidingBanner } from '@/components/sliding-banner'
import { StoriesList } from '@/components/stories-list'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api'

export const metadata: Metadata = {
  title: 'MyTruyen - Đọc truyện online',
  description: 'Đọc truyện online, truyện hay nhất, truyện hot, truyện full',
}

export default async function Home() {
  const [recommended, hot, complete, newest] = await Promise.all([
    api.book.getList({ page: 1, limit: 10, sort: '-rating' }),
    api.book.getList({ page: 1, limit: 10, sort: '-comment_count' }),
    api.book.getList({ page: 1, limit: 10, sort: '-rating', status: 2 }),
    api.book.getList({ page: 1, limit: 12, sort: '-created_at' }),
  ])
  const lists = [
    { label: 'Đề cử', stories: recommended.data, href: '/de-cu' },
    { label: 'Truyện hot', stories: hot.data, href: '/truyen-hot' },
    { label: 'Hoàn thành', stories: complete.data, href: '/truyen-hoan-thanh' },
  ]

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="sr-only">My Truyện - Đọc truyện online</h1>
      <SlidingBanner />
      <ReadingHistory />
      <Section title="Truyện nổi bật" icon={Star}>
        <Tabs defaultValue={lists[0].href}>
          <TabsList className="mb-4">
            {lists.map(({ label, href }) => (
              <TabsTrigger key={href} value={href}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {lists.map(({ stories, href }) => (
            <TabsContent key={href} value={href}>
              <StoriesList stories={stories} vertical={false} href={href} />
            </TabsContent>
          ))}
        </Tabs>
      </Section>
      <Section title="Vừa lên chương" icon={Clock} href="/truyen-moi-len-chuong">
        <NewChapter />
      </Section>
      <Section
        title="Truyện mới đăng"
        icon={Sparkles}
        href="/truyen?sort=-created_at"
      >
        <StoriesList stories={newest.data} vertical />
      </Section>
    </div>
  )
}

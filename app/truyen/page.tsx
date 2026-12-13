import type { Metadata } from 'next'

import { StoryBrowser } from '@/components/story-browser'

export const metadata: Metadata = {
  title: 'Tất cả truyện - My Truyện',
  description: 'Lọc và sắp xếp toàn bộ truyện trên My Truyện',
}

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold">Tất cả truyện</h1>
      <p className="mb-6 text-muted-foreground">Lọc và sắp xếp toàn bộ truyện trên My Truyện</p>
      <StoryBrowser />
    </div>
  )
}

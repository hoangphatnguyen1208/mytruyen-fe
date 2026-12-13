import type { Metadata } from 'next'

import { StoryBrowser } from '@/components/story-browser'

export const metadata: Metadata = {
  title: 'Truyện đề cử - My Truyện',
  description: 'Những truyện được độc giả đánh giá cao nhất',
}

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold">Truyện đề cử</h1>
      <p className="mb-6 text-muted-foreground">Những truyện được độc giả đánh giá cao nhất</p>
      <StoryBrowser defaultSort="-rating" />
    </div>
  )
}

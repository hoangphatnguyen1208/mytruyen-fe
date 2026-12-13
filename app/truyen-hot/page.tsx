import type { Metadata } from 'next'

import { StoryBrowser } from '@/components/story-browser'

export const metadata: Metadata = {
  title: 'Truyện hot - My Truyện',
  description: 'Những truyện được bàn luận nhiều nhất',
}

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold">Truyện hot</h1>
      <p className="mb-6 text-muted-foreground">Những truyện được bàn luận nhiều nhất</p>
      <StoryBrowser defaultSort="-comment_count" />
    </div>
  )
}

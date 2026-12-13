import type { Metadata } from 'next'

import { StoryBrowser } from '@/components/story-browser'

export const metadata: Metadata = {
  title: 'Truyện hoàn thành - My Truyện',
  description: 'Những truyện đã ra đủ chương',
}

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold">Truyện hoàn thành</h1>
      <p className="mb-6 text-muted-foreground">Những truyện đã ra đủ chương</p>
      <StoryBrowser fixed={{ status: '2' }} defaultSort="-rating" />
    </div>
  )
}

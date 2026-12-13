import type { Metadata } from 'next'

import { StoryBrowser } from '@/components/story-browser'

export const metadata: Metadata = {
  title: 'Mới lên chương - My Truyện',
  description: 'Những truyện vừa có chương mới',
}

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-3xl font-bold">Mới lên chương</h1>
      <p className="mb-6 text-muted-foreground">Những truyện vừa có chương mới</p>
      <StoryBrowser />
    </div>
  )
}

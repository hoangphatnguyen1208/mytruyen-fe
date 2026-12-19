import { cache } from 'react'
import type { Metadata } from 'next'

import { NotFound } from '@/components/not-found'
import { StoryDetail } from '@/components/story-detail'
import { api } from '@/lib/api'

const getStory = cache((slug: string) =>
  api.book.getBySlug(slug, { fresh: true }),
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const story = await getStory(slug)
  return { title: story?.name || 'Truyện' }
}

interface Props {
  params: Promise<{
    slug: string
  }>
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params
  const story = await getStory(slug)
  if (!story) {
    return <NotFound message="Truyện không tồn tại" />
  }

  return <StoryDetail story={story} />
}

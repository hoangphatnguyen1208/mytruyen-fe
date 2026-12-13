import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { StoryBrowser } from '@/components/story-browser'
import { api } from '@/lib/api'

interface Props {
  params: Promise<{ slug: string }>
}

// Built ahead of time, so visiting a genre doesn't run a server function.
export async function generateStaticParams() {
  const genres = await api.genre.list().catch(() => [])
  return genres.map(({ slug }) => ({ slug }))
}

async function findGenre({ params }: Props) {
  const { slug } = await params
  const genres = await api.genre.list()
  return genres.find((genre) => genre.slug === slug) ?? notFound()
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const genre = await findGenre(props)
  return { title: `Truyện ${genre.name} - My Truyện` }
}

export default async function GenrePage(props: Props) {
  const genre = await findGenre(props)
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="mb-6 text-3xl font-bold">Truyện {genre.name}</h1>
      <StoryBrowser fixed={{ genre: genre.slug }} />
    </div>
  )
}

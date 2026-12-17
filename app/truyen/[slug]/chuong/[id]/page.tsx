import type { Metadata } from 'next'

import { ChapterReader } from '@/components/reader/chapter-reader'
import { NotFound } from '@/components/not-found'
import { api } from '@/lib/api'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string; id: string }>
}): Promise<Metadata> {
    const { slug, id } = await params
    const story = await api.book.getBySlug(slug)
    return {
        title: story?.name ? `${story.name} - Chương ${id}` : `Chương ${id}`,
    }
}

interface Props {
    params: Promise<{
        slug: string
        id: string
    }>
}

export default async function ChapterPage({ params }: Props) {
    const { slug, id } = await params
    const chapterIndex = /^\d+$/.test(id) ? Number(id) : Number.NaN

    if (!Number.isSafeInteger(chapterIndex) || chapterIndex < 1) {
        return <NotFound message="Chương không tồn tại" />
    }

    const story = await api.book.getBySlug(slug)

    if (!story) {
        return <NotFound message="Truyện không tồn tại" />
    }

    return (
        <ChapterReader
            story={story}
            slug={slug}
            chapterIndex={chapterIndex}
        />
    )
}

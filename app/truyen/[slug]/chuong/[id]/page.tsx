import Link from '@/components/link'
import { ArrowLeft, ArrowRight, List } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Metadata } from 'next'
import { NotFound } from '@/components/not-found'
import { ReadingContent } from '@/components/reading-content'
import { ReadingTracker } from '@/components/reading-tracker'
import { api } from '@/lib/api'

const DEMO_CHAPTER_CONTENT = `Đây là nội dung minh họa cho phiên bản demo của dự án.

Dự án được xây dựng với mục đích học tập và không cung cấp nội dung truyện nhằm tránh vi phạm bản quyền.`

export async function generateMetadata({
    params,
}: {
    params: { slug: string; id: string }
}): Promise<Metadata> {
    const { slug, id } = await params
    const story = await api.book.getBySlug(slug)
    return {
        title: story?.name ? `${story.name} - Chương ${id}` : `Chương ${id}`,
    }
}

interface Props {
    params: {
        slug: string
        id: string
    }
}

export default async function ChapterPage({ params }: Props) {
    const { slug, id } = await params
    const chapterId = Number.parseInt(id)

    const story = await api.book.getBySlug(slug)

    // Get chapter details and navigation information
    const chapters_detail = story
        ? await api.book.getChapters(story.id)
        : []
    const chapterDetail = chapters_detail.find((c) => c.index === chapterId)
    const navigation = story
        ? await api.chapter.getNavigation(story.id, chapterId)
        : { prev: null, next: null }

    if (!story) {
        return <NotFound message="Truyện không tồn tại" />
    }

    const name = chapterDetail?.name?.trim() ?? ''
    // Most chapter names already start with their number.
    const title = /^chương\s/i.test(name)
        ? name
        : `Chương ${chapterId}${name && `: ${name}`}`
    const chapterNav = (
        <ChapterNav
            slug={slug}
            prev={navigation.prev?.index}
            next={navigation.next?.index}
        />
    )

    return (
        // About 75 letters per line at the default size, which is comfortable to read.
        <div className="mx-auto max-w-3xl px-4 py-6">
            <header className="mb-6">
                <Link
                    href={`/truyen/${slug}`}
                    className="text-muted-foreground hover:text-primary"
                >
                    {story.name}
                </Link>
                <h1 className="text-2xl font-bold">{title}</h1>
            </header>
            {chapterNav}
            {/* Invisible component to track reading progress */}
            <ReadingTracker
                story={story}
                chapterId={chapterId}
                chapterName={chapterDetail?.name}
            />
            <ReadingContent
                content={DEMO_CHAPTER_CONTENT}
                slug={slug}
                chapterId={chapterId}
            />
            {chapterNav}
        </div>
    )
}

function ChapterNav({
    slug,
    prev,
    next,
}: {
    slug: string
    prev?: number
    next?: number
}) {
    return (
        <nav
            aria-label="Chuyển chương"
            className="mb-6 grid grid-cols-3 gap-2 sm:gap-3"
        >
            <Button variant="outline" asChild={!!prev} disabled={!prev}>
                {prev ? (
                    <Link href={`/truyen/${slug}/chuong/${prev}`}>
                        <PrevLabel />
                    </Link>
                ) : (
                    <PrevLabel />
                )}
            </Button>
            <Button variant="outline" asChild>
                <Link href={`/truyen/${slug}#danh-sach-chuong`}>
                    <List className="mr-2 h-4 w-4" />
                    Mục lục
                </Link>
            </Button>
            <Button variant="outline" asChild={!!next} disabled={!next}>
                {next ? (
                    <Link href={`/truyen/${slug}/chuong/${next}`}>
                        <NextLabel />
                    </Link>
                ) : (
                    <NextLabel />
                )}
            </Button>
        </nav>
    )
}

function PrevLabel() {
    return (
        <>
            <ArrowLeft className="mr-2 h-4 w-4" />
            <span className="sm:hidden">Trước</span>
            <span className="hidden sm:inline">Chương trước</span>
        </>
    )
}

function NextLabel() {
    return (
        <>
            <span className="sm:hidden">Tiếp</span>
            <span className="hidden sm:inline">Chương tiếp</span>
            <ArrowRight className="ml-2 h-4 w-4" />
        </>
    )
}

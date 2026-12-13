import Link from '@/components/link'
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Metadata } from 'next'
import { NotFound } from '@/components/not-found'
import { BackToTop } from '@/components/back-to-top'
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

    // Get previous and next chapter IDs for navigation
    const prevChapterId = navigation.prev?.index || null
    const nextChapterId = navigation.next?.index || null

    return (
        <div className="mx-auto max-w-6xl px-4 py-6">
            {' '}
            <header className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">{story.name}</h1>
                    <p className="text-muted-foreground">
                        Chương {chapterId}: {chapterDetail?.name || ''}
                    </p>
                </div>
                <Link
                    href={`/truyen/${slug}`}
                    className="flex items-center text-muted-foreground hover:text-foreground"
                >
                    <BookOpen className="mr-1 h-4 w-4" />
                    <span className="text-sm">Thông tin truyện</span>
                </Link>
            </header>
            {/* Chapter navigation */}
            <div className="mb-6 flex justify-between">
                {prevChapterId ? (
                    <Button variant="outline" asChild>
                        <Link
                            href={`/truyen/${slug}/chuong/${prevChapterId}`}
                            className="flex items-center"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Chương trước
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" disabled>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Chương trước
                    </Button>
                )}

                {nextChapterId ? (
                    <Button variant="outline" asChild>
                        <Link
                            href={`/truyen/${slug}/chuong/${nextChapterId}`}
                            className="flex items-center"
                        >
                            Chương tiếp
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" disabled>
                        Chương tiếp
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
            </div>{' '}
            {/* Invisible component to track reading progress */}
            <ReadingTracker
                story={story}
                chapterId={chapterId}
                chapterName={chapterDetail?.name}
            />
            {/* Chapter content */}
            <ReadingContent
                content={DEMO_CHAPTER_CONTENT}
                slug={slug}
                chapterId={chapterId}
            />
            {/* Bottom chapter navigation */}
            <div className="mb-6 flex justify-between">
                {prevChapterId ? (
                    <Button variant="outline" asChild>
                        <Link
                            href={`/truyen/${slug}/chuong/${prevChapterId}`}
                            className="flex items-center"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Chương trước
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" disabled>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Chương trước
                    </Button>
                )}

                {nextChapterId ? (
                    <Button variant="outline" asChild>
                        <Link
                            href={`/truyen/${slug}/chuong/${nextChapterId}`}
                            className="flex items-center"
                        >
                            Chương tiếp
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                ) : (
                    <Button variant="outline" disabled>
                        Chương tiếp
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
            </div>{' '}
            {/* Return to story link */}
            <div className="text-center">
                <Button variant="link" asChild>
                    <Link
                        href={`/truyen/${slug}`}
                        className="flex items-center justify-center"
                    >
                        <BookOpen className="mr-2 h-4 w-4" />
                        Quay lại trang thông tin truyện
                    </Link>
                </Button>
            </div>
            <BackToTop />
        </div>
    )
}

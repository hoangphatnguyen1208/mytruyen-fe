"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, List } from "lucide-react"

import Link from "@/components/link"
import { Button } from "@/components/ui/button"
import { ReadingContent } from "@/components/reading-content"
import { ReadingTracker } from "@/components/reading-tracker"
import { api } from "@/lib/api"
import {
    decryptChapterContent,
    splitChapterParagraphs,
} from "@/lib/chapter-crypto"
import type { Story } from "@/types/api"

interface Props {
    story: Story
    slug: string
    chapterIndex: number
}

interface LoadedChapterState {
    chapterName?: string
    paragraphs: string[]
    prevIndex: number | null
    nextIndex: number | null
    isLocked: boolean
    unlockPrice: number
    isLoading: boolean
    error: string | null
}

function formatChapterTitle(chapterIndex: number, name?: string): string {
    const trimmed = name?.trim() ?? ""
    if (!trimmed) {
        return `Chương ${chapterIndex}`
    }
    return /^chương\s/i.test(trimmed)
        ? trimmed
        : `Chương ${chapterIndex}: ${trimmed}`
}

export function ChapterReader({ story, slug, chapterIndex }: Props) {
    const [reloadTick, setReloadTick] = useState(0)
    const [state, setState] = useState<LoadedChapterState>({
        chapterName: undefined,
        paragraphs: [],
        prevIndex: null,
        nextIndex: null,
        isLocked: false,
        unlockPrice: 0,
        isLoading: true,
        error: null,
    })

    const handleRetry = useCallback(() => {
        setReloadTick((tick) => tick + 1)
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        let active = true

        setState({
            chapterName: undefined,
            paragraphs: [],
            prevIndex: null,
            nextIndex: null,
            isLocked: false,
            unlockPrice: 0,
            isLoading: true,
            error: null,
        })

        async function loadAndDecrypt() {
            try {
                const sourceData = await api.chapter.getSourceContent(
                    story.id,
                    chapterIndex,
                    {
                        signal: controller.signal,
                        bypassCache: reloadTick > 0,
                    },
                )

                if (!active) return

                if (!sourceData) {
                    setState((prev) => ({
                        ...prev,
                        isLoading: false,
                        error: "Không tìm thấy chương này.",
                    }))
                    return
                }

                let paragraphs: string[] = []
                if (sourceData.encrypted_content) {
                    const plaintext = await decryptChapterContent(
                        sourceData.encrypted_content,
                        sourceData.encryption,
                    )
                    if (!active) return
                    paragraphs = splitChapterParagraphs(
                        plaintext,
                        sourceData.name,
                    )
                }

                setState({
                    chapterName: sourceData.name,
                    paragraphs,
                    prevIndex: sourceData.prev_index,
                    nextIndex: sourceData.next_index,
                    isLocked: sourceData.is_locked,
                    unlockPrice: sourceData.unlock_price,
                    isLoading: false,
                    error: null,
                })
            } catch (err) {
                if (!active || controller.signal.aborted) return
                const message =
                    err instanceof Error && err.message
                        ? err.message
                        : "Không thể tải hoặc giải mã nội dung chương."
                setState((prev) => ({
                    ...prev,
                    isLoading: false,
                    error: message,
                }))
            }
        }

        void loadAndDecrypt()

        return () => {
            active = false
            controller.abort()
        }
    }, [story.id, chapterIndex, reloadTick])

    const title = formatChapterTitle(chapterIndex, state.chapterName)

    useEffect(() => {
        if (state.chapterName) {
            document.title = `${story.name} - ${title}`
        }
    }, [story.name, title, state.chapterName])

    const chapterNav = (
        <ChapterNav
            slug={slug}
            prev={state.prevIndex}
            next={state.nextIndex}
        />
    )

    return (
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
            <ReadingTracker
                story={story}
                chapterId={chapterIndex}
                chapterName={state.chapterName}
            />
            <ReadingContent
                paragraphs={state.paragraphs}
                isLoading={state.isLoading}
                error={state.error}
                isLocked={state.isLocked}
                unlockPrice={state.unlockPrice}
                onRetry={handleRetry}
                slug={slug}
                chapterId={chapterIndex}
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
    prev: number | null
    next: number | null
}) {
    return (
        <nav
            aria-label="Chuyển chương"
            className="mb-6 grid grid-cols-3 gap-2 sm:gap-3"
        >
            <Button variant="outline" asChild={prev !== null} disabled={prev === null}>
                {prev !== null ? (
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
            <Button variant="outline" asChild={next !== null} disabled={next === null}>
                {next !== null ? (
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

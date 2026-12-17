'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { ALargeSmall } from 'lucide-react'

import { ReadingTracker } from '@/components/reading-tracker'
import { Button } from '@/components/ui/button'
import { getReadingProgress, saveReadingProgress } from '@/lib/reading-history'
import { cn } from '@/lib/utils'
import type { Story } from '@/types/api'

import { ChapterBody, ChapterEndNav, ResumeNotice } from './chapter-body'
import { ChapterListSheet } from './chapter-list-sheet'
import {
  ReaderBottomBar,
  ReaderProgressBar,
  ReaderTopBar,
  barItemClass,
} from './reader-bars'
import { readerSerif } from './reader-fonts'
import { ReaderSettingsPopover } from './reader-settings'
import {
  chapterIndexFromLocation,
  chapterPath,
  formatChapterTitle,
  isTypingTarget,
} from './reader-utils'
import { prefetchChapter, useChapter } from './use-chapter'
import {
  useIsomorphicLayoutEffect,
  useReaderPreferences,
} from './use-reader-preferences'
import { scrollToArticleProgress, useReaderScroll } from './use-reader-scroll'

interface Props {
  story: Story
  slug: string
  chapterIndex: number
}

type Panel = 'toc' | 'settings-top' | 'settings-bottom' | null

/** Fetch the next chapter once this share of the current one has been read. */
const PREFETCH_AT = 0.3
/** A saved position this close to either end is not worth jumping to. */
const RESUME_RANGE = { min: 0.02, max: 0.97 }

/**
 * The chapter reader. Moving between chapters stays on the client: the address bar is updated
 * with history.pushState and the text is fetched and decrypted in the browser, so no chapter
 * costs a server render on Vercel.
 */
export function ChapterReader({ story, slug, chapterIndex: routeIndex }: Props) {
  const [index, setIndex] = useState(
    () => chapterIndexFromLocation(slug) ?? routeIndex,
  )
  const [panel, setPanel] = useState<Panel>(null)
  const [resumePercent, setResumePercent] = useState<number | null>(null)

  const articleRef = useRef<HTMLElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef(index)
  const progress = useRef(0)
  /** Where each chapter was left during this visit, for the back and forward buttons. */
  const leftAt = useRef(new Map<number, number>())
  const pendingRestore = useRef<{ index: number; progress: number } | null>(null)
  const restoredFor = useRef<number | null>(null)
  const prefetchedFor = useRef<number | null>(null)
  const saveTimer = useRef<number | undefined>(undefined)

  const { prefs, theme, fontSize, updatePrefs, setReaderTheme, resetPrefs } =
    useReaderPreferences()
  const { view, reload } = useChapter(story.id, index)
  const chapter = view.status === 'ready' ? view.chapter : null
  const hasText = Boolean(chapter && chapter.paragraphs.length > 0)
  const prevIndex = chapter ? chapter.prevIndex : index > 1 ? index - 1 : null
  const nextIndex = chapter
    ? chapter.nextIndex
    : (story.chapter_count ?? 0) > index
      ? index + 1
      : null
  const title = formatChapterTitle(index, chapter?.name)
  const storyHref = `/truyen/${slug}`

  // A link from elsewhere in the site can render this page for another chapter.
  useEffect(() => {
    setIndex(chapterIndexFromLocation(slug) ?? routeIndex)
  }, [slug, routeIndex])

  useEffect(() => {
    indexRef.current = index
  }, [index])

  const handleProgress = (value: number) => {
    progress.current = value
    if (!chapter || !hasText) return

    if (
      chapter.nextIndex !== null &&
      value >= PREFETCH_AT &&
      prefetchedFor.current !== index
    ) {
      prefetchedFor.current = index
      prefetchChapter(story.id, chapter.nextIndex)
    }

    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(
      () => saveReadingProgress(story.id, index, value),
      700,
    )
  }

  const { barsVisible, setBarsVisible, remeasure } = useReaderScroll({
    articleRef,
    progressBarRef,
    onProgress: handleProgress,
  })
  const showBars = barsVisible || panel !== null || view.status !== 'ready'

  const navigate = useCallback(
    (target: number) => {
      if (!Number.isSafeInteger(target) || target < 1) return
      setPanel(null)
      if (target === indexRef.current) return
      leftAt.current.set(indexRef.current, progress.current)
      pendingRestore.current = null
      const url = chapterPath(slug, target)
      if (window.location.pathname !== url) {
        window.history.pushState(null, '', url)
      }
      setIndex(target)
    },
    [slug],
  )

  // Back and forward between chapters opened in the reader.
  useEffect(() => {
    const onPopState = () => {
      const target = chapterIndexFromLocation(slug)
      if (target === null || target === indexRef.current) return
      leftAt.current.set(indexRef.current, progress.current)
      const position = leftAt.current.get(target)
      pendingRestore.current =
        position === undefined ? null : { index: target, progress: position }
      setPanel(null)
      setIndex(target)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [slug])

  // A new chapter starts at the top with the bars showing.
  const shownIndex = useRef(index)
  useIsomorphicLayoutEffect(() => {
    if (shownIndex.current === index) return
    shownIndex.current = index
    restoredFor.current = null
    progress.current = 0
    window.clearTimeout(saveTimer.current)
    window.scrollTo(0, 0)
    setBarsVisible(true)
    setResumePercent(null)
  }, [index, setBarsVisible])

  // Once the text is in, go back to where this chapter was left, if anywhere.
  useIsomorphicLayoutEffect(() => {
    if (!hasText || restoredFor.current === index) return
    restoredFor.current = index
    const fromHistory =
      pendingRestore.current?.index === index
        ? null
        : getReadingProgress(story.id, index)
    const target =
      pendingRestore.current?.index === index
        ? pendingRestore.current.progress
        : fromHistory !== null &&
            fromHistory > RESUME_RANGE.min &&
            fromHistory < RESUME_RANGE.max
          ? fromHistory
          : null
    pendingRestore.current = null
    if (target !== null && target > 0) {
      scrollToArticleProgress(articleRef.current, target)
      if (fromHistory !== null) setResumePercent(Math.round(target * 100))
    }
  }, [hasText, index, story.id])

  useEffect(() => {
    remeasure()
  }, [view, prefs, fontSize, remeasure])

  useEffect(() => {
    if (resumePercent === null) return
    const timer = window.setTimeout(() => setResumePercent(null), 8000)
    return () => window.clearTimeout(timer)
  }, [resumePercent])

  useEffect(() => {
    if (chapter) document.title = `${story.name} - ${title}`
  }, [chapter, story.name, title])

  // Keep the position when the tab is hidden or closed.
  useEffect(() => {
    if (!hasText) return
    const flush = () => {
      if (document.visibilityState === 'hidden') {
        saveReadingProgress(story.id, index, progress.current)
      }
    }
    document.addEventListener('visibilitychange', flush)
    return () => document.removeEventListener('visibilitychange', flush)
  }, [hasText, story.id, index])

  useEffect(() => () => window.clearTimeout(saveTimer.current), [])

  // ← and → move between chapters on a keyboard.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        panel !== null ||
        isTypingTarget(event.target)
      ) {
        return
      }
      const target =
        event.key === 'ArrowLeft'
          ? prevIndex
          : event.key === 'ArrowRight'
            ? nextIndex
            : null
      if (target !== null) {
        event.preventDefault()
        navigate(target)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [panel, prevIndex, nextIndex, navigate])

  // On touch screens a tap on the text shows or hides the bars, as in reading apps.
  const handleArticleClick = (event: MouseEvent<HTMLElement>) => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    if ((event.target as HTMLElement).closest('a, button, input')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return
    setBarsVisible((visible) => !visible)
  }

  const openToc = () => setPanel('toc')
  const revealBars = () => setBarsVisible(true)
  const settings = {
    prefs,
    theme,
    fontSize,
    onChange: updatePrefs,
    onThemeChange: setReaderTheme,
    onReset: resetPrefs,
  }

  return (
    <div className={cn(readerSerif.variable, 'min-h-screen')}>
      <ReaderProgressBar ref={progressBarRef} />

      <ReaderTopBar
        visible={showBars}
        onReveal={revealBars}
        storyName={story.name}
        storyHref={storyHref}
        title={title}
        slug={slug}
        prevIndex={prevIndex}
        nextIndex={nextIndex}
        onNavigate={navigate}
        onOpenToc={openToc}
        settings={
          <ReaderSettingsPopover
            {...settings}
            open={panel === 'settings-top'}
            onOpenChange={(open) => setPanel(open ? 'settings-top' : null)}
            side="bottom"
            align="end"
          >
            <Button variant="ghost" size="sm">
              <ALargeSmall />
              Tùy chỉnh
            </Button>
          </ReaderSettingsPopover>
        }
      />

      <ChapterBody
        ref={articleRef}
        view={view}
        title={title}
        storyName={story.name}
        storyHref={storyHref}
        onRetry={reload}
        onClick={handleArticleClick}
      />

      {view.status !== 'loading' && (
        <ChapterEndNav
          slug={slug}
          index={index}
          prevIndex={prevIndex}
          nextIndex={nextIndex}
          onNavigate={navigate}
          onOpenToc={openToc}
          storyHref={storyHref}
        />
      )}

      <ReaderBottomBar
        visible={showBars}
        onReveal={revealBars}
        onOpenToc={openToc}
        slug={slug}
        prevIndex={prevIndex}
        nextIndex={nextIndex}
        onNavigate={navigate}
        settings={
          <ReaderSettingsPopover
            {...settings}
            open={panel === 'settings-bottom'}
            onOpenChange={(open) => setPanel(open ? 'settings-bottom' : null)}
            side="top"
          >
            <button type="button" className={barItemClass}>
              <ALargeSmall />
              Tùy chỉnh
            </button>
          </ReaderSettingsPopover>
        }
      />

      <ChapterListSheet
        open={panel === 'toc'}
        onOpenChange={(open) => setPanel(open ? 'toc' : null)}
        story={story}
        slug={slug}
        currentIndex={index}
        onNavigate={navigate}
      />

      {resumePercent !== null && (
        <ResumeNotice
          percent={resumePercent}
          onRestart={() => {
            setResumePercent(null)
            window.scrollTo(0, 0)
          }}
          onDismiss={() => setResumePercent(null)}
        />
      )}

      <ReadingTracker
        story={story}
        chapterId={index}
        chapterName={chapter?.name}
      />
    </div>
  )
}

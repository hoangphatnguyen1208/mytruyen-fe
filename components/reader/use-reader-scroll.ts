'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

/** Pixels of scrolling in one direction before the bars hide or come back. */
const DIRECTION_THRESHOLD = 12
/** Near the top or the bottom of the page the bars always show. */
const EDGE_ZONE = 64

/** How far the article has been read: 0 at its top, 1 when its end reaches the screen's bottom. */
export function articleProgress(article: HTMLElement | null): number {
  if (!article) return 0
  const rect = article.getBoundingClientRect()
  const distance = rect.height - window.innerHeight
  if (distance <= 0) return 1
  return Math.min(1, Math.max(0, -rect.top / distance))
}

/** Scrolls so that the given share of the article has been read. */
export function scrollToArticleProgress(
  article: HTMLElement | null,
  progress: number,
): void {
  if (!article) return
  const rect = article.getBoundingClientRect()
  const top = rect.top + window.scrollY
  const distance = Math.max(0, rect.height - window.innerHeight)
  window.scrollTo(0, Math.round(top + distance * progress))
}

/**
 * Hides the reader's bars while scrolling down and shows them on the way back up, and reports
 * reading progress on every frame that scrolled. The progress bar is moved directly, without
 * a React render per frame.
 */
export function useReaderScroll(options: {
  articleRef: RefObject<HTMLElement | null>
  progressBarRef: RefObject<HTMLElement | null>
  onProgress: (progress: number) => void
}) {
  const { articleRef, progressBarRef } = options
  const [barsVisible, setBarsVisible] = useState(true)
  const onProgress = useRef(options.onProgress)
  const schedule = useRef<() => void>(() => {})

  useEffect(() => {
    onProgress.current = options.onProgress
  })

  useEffect(() => {
    let anchorY = window.scrollY
    let frame = 0

    const update = () => {
      frame = 0
      const y = window.scrollY
      const bottom =
        document.documentElement.scrollHeight - window.innerHeight - EDGE_ZONE
      if (y < EDGE_ZONE || y > bottom) {
        setBarsVisible(true)
        anchorY = y
      } else if (y - anchorY > DIRECTION_THRESHOLD) {
        setBarsVisible(false)
        anchorY = y
      } else if (anchorY - y > DIRECTION_THRESHOLD) {
        setBarsVisible(true)
        anchorY = y
      }

      const progress = articleProgress(articleRef.current)
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`
      }
      onProgress.current(progress)
    }

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    schedule.current = requestUpdate

    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate)
    requestUpdate()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
      schedule.current = () => {}
    }
  }, [articleRef, progressBarRef])

  /** Measures again, for when the content changed without a scroll. */
  const remeasure = useCallback(() => schedule.current(), [])

  return { barsVisible, setBarsVisible, remeasure }
}

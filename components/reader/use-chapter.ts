'use client'

import { useCallback, useEffect, useState } from 'react'

import { api } from '@/lib/api'
import {
  decryptChapterContent,
  splitChapterParagraphs,
} from '@/lib/chapter-crypto'

import { countWords } from './reader-utils'

export interface LoadedChapter {
  index: number
  name: string
  paragraphs: string[]
  prevIndex: number | null
  nextIndex: number | null
  isLocked: boolean
  unlockPrice: number
  wordCount: number
}

export type ChapterView =
  | { status: 'loading' }
  | { status: 'ready'; chapter: LoadedChapter }
  | { status: 'missing' }
  | { status: 'error'; message: string }

/**
 * Decrypted chapters kept for this visit, so moving back and forth, or into a chapter that was
 * fetched ahead, shows the text at once. The page never sends them anywhere.
 */
const MAX_KEPT_CHAPTERS = 12
const keptChapters = new Map<string, LoadedChapter>()
const pendingChapters = new Map<string, Promise<LoadedChapter | null>>()

function chapterKey(storyId: number | string, index: number): string {
  return `${storyId}:${index}`
}

function keepChapter(key: string, chapter: LoadedChapter): void {
  keptChapters.delete(key)
  keptChapters.set(key, chapter)
  while (keptChapters.size > MAX_KEPT_CHAPTERS) {
    const oldest = keptChapters.keys().next().value
    if (oldest === undefined) break
    keptChapters.delete(oldest)
  }
}

async function fetchChapter(
  storyId: number | string,
  index: number,
  bypassCache: boolean,
): Promise<LoadedChapter | null> {
  const source = await api.chapter.getSourceContent(storyId, index, {
    bypassCache,
  })
  if (!source) {
    return null
  }

  const paragraphs = source.encrypted_content
    ? splitChapterParagraphs(
        await decryptChapterContent(source.encrypted_content, source.encryption),
        source.name,
      )
    : []

  return {
    index: source.index ?? index,
    name: source.name,
    paragraphs,
    prevIndex: source.prev_index,
    nextIndex: source.next_index,
    isLocked: source.is_locked,
    unlockPrice: source.unlock_price,
    wordCount: countWords(paragraphs),
  }
}

/** Resolves to null when the chapter does not exist. Concurrent calls share one request. */
export function loadChapter(
  storyId: number | string,
  index: number,
  options: { force?: boolean } = {},
): Promise<LoadedChapter | null> {
  const key = chapterKey(storyId, index)
  if (options.force) {
    keptChapters.delete(key)
  } else {
    const kept = keptChapters.get(key)
    if (kept) return Promise.resolve(kept)
    const pending = pendingChapters.get(key)
    if (pending) return pending
  }

  const request = fetchChapter(storyId, index, Boolean(options.force))
    .then((chapter) => {
      if (chapter) keepChapter(key, chapter)
      return chapter
    })
    .finally(() => {
      if (pendingChapters.get(key) === request) pendingChapters.delete(key)
    })
  pendingChapters.set(key, request)
  return request
}

/** Fetches and decrypts a chapter in the background; failures are ignored. */
export function prefetchChapter(storyId: number | string, index: number): void {
  loadChapter(storyId, index).catch(() => {})
}

function viewFromKept(storyId: number | string, index: number): ChapterView {
  const kept = keptChapters.get(chapterKey(storyId, index))
  return kept ? { status: 'ready', chapter: kept } : { status: 'loading' }
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Không thể tải nội dung chương.'
}

/** The chapter to show for a story and index, with a way to try again after an error. */
export function useChapter(storyId: number | string, index: number) {
  const key = chapterKey(storyId, index)
  const [state, setState] = useState(() => ({
    key,
    view: viewFromKept(storyId, index),
  }))
  const [retry, setRetry] = useState<{ key: string; count: number } | null>(
    null,
  )

  // Another chapter: show it in this same render if it is already here, the skeleton if not.
  let view = state.view
  if (state.key !== key) {
    view = viewFromKept(storyId, index)
    setState({ key, view })
  }

  const force = retry?.key === key
  useEffect(() => {
    let active = true
    loadChapter(storyId, index, { force })
      .then((chapter) => {
        if (!active) return
        setState((current) =>
          current.key === key &&
          current.view.status === 'ready' &&
          current.view.chapter === chapter
            ? current
            : {
                key,
                view: chapter
                  ? { status: 'ready', chapter }
                  : { status: 'missing' },
              },
        )
      })
      .catch((error) => {
        if (active) setState({ key, view: { status: 'error', message: errorMessage(error) } })
      })
    return () => {
      active = false
    }
  }, [storyId, index, key, force, retry])

  const reload = useCallback(() => {
    setState({ key, view: { status: 'loading' } })
    setRetry((current) => ({ key, count: (current?.count ?? 0) + 1 }))
  }, [key])

  return { view, reload }
}

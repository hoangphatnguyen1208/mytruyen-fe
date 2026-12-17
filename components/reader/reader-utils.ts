export function chapterPath(slug: string, index: number): string {
  return `/truyen/${slug}/chuong/${index}`
}

/** The chapter number in the address bar, if it is a chapter of this story. */
export function chapterIndexFromLocation(slug: string): number | null {
  if (typeof window === 'undefined') {
    return null
  }
  const match = window.location.pathname.match(/^\/truyen\/([^/]+)\/chuong\/(\d+)\/?$/)
  if (!match || decodeURIComponent(match[1]) !== decodeURIComponent(slug)) {
    return null
  }
  const index = Number(match[2])
  return Number.isSafeInteger(index) && index >= 1 ? index : null
}

export function formatChapterTitle(index: number, name?: string): string {
  const trimmed = name?.trim() ?? ''
  if (!trimmed) {
    return `Chương ${index}`
  }
  return /^chương\s/i.test(trimmed) ? trimmed : `Chương ${index}: ${trimmed}`
}

/** "Chương 12: Gặp lại" becomes "Gặp lại", for lists that already show the number. */
export function shortChapterName(index: number, name?: string): string {
  const stripped = (name ?? '')
    .trim()
    .replace(/^chương\s*\d+\s*[:.\-–—]?\s*/i, '')
  return stripped || `Chương ${index}`
}

export function countWords(paragraphs: string[]): number {
  return paragraphs.reduce(
    (total, paragraph) => total + (paragraph.match(/\S+/g)?.length ?? 0),
    0,
  )
}

/** About 300 Vietnamese syllables a minute for silent reading. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 300))
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

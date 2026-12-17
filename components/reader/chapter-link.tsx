'use client'

import { forwardRef, type AnchorHTMLAttributes } from 'react'

import { chapterPath } from './reader-utils'

interface ChapterLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  slug: string
  index: number
  /** Switches chapters inside the reader, without a server round trip. */
  onNavigate: (index: number) => void
}

/**
 * A real link to a chapter, so it can be opened in a new tab or copied, that switches the
 * chapter in place on a plain click.
 */
export const ChapterLink = forwardRef<HTMLAnchorElement, ChapterLinkProps>(
  function ChapterLink({ slug, index, onNavigate, onClick, ...props }, ref) {
    return (
      <a
        ref={ref}
        href={chapterPath(slug, index)}
        onClick={(event) => {
          onClick?.(event)
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return
          }
          event.preventDefault()
          onNavigate(index)
        }}
        {...props}
      />
    )
  },
)

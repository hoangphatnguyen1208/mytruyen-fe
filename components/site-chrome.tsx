'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

import { READER_PATH_PATTERN } from '@/lib/reader-preferences'

/**
 * Leaves out site-wide parts (header, footer, back-to-top button) on chapter pages, where the
 * reader brings its own bars and the text gets the whole screen.
 */
export function HideInReader({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  if (pathname && READER_PATH_PATTERN.test(pathname)) {
    return null
  }
  return <>{children}</>
}

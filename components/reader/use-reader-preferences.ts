'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import {
  DEFAULT_READER_PREFS,
  applyReaderPrefs,
  clearReaderPrefs,
  loadReaderPrefs,
  normalizeReaderPrefs,
  saveReaderPrefs,
  type ReaderPreferences,
} from '@/lib/reader-preferences'

export const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The reader's display preferences, kept in step with <html> while the reader is open and
 * removed again when it closes, so the rest of the site keeps its own theme.
 */
export function useReaderPreferences() {
  // Null until read from storage; the bootstrap script has already applied the saved values.
  const [prefs, setPrefs] = useState<ReaderPreferences | null>(null)
  const latest = useRef<ReaderPreferences>(DEFAULT_READER_PREFS)

  useIsomorphicLayoutEffect(() => {
    setPrefs(loadReaderPrefs())
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (prefs) {
      latest.current = prefs
      applyReaderPrefs(prefs)
    }
  }, [prefs])

  // A layout cleanup, not a passive one: when one chapter page replaces another, it has to run
  // before the new reader applies its values, not after.
  useIsomorphicLayoutEffect(() => () => clearReaderPrefs(), [])

  const updatePrefs = useCallback((patch: Partial<ReaderPreferences>) => {
    const next = normalizeReaderPrefs({ ...latest.current, ...patch })
    saveReaderPrefs(next)
    setPrefs(next)
  }, [])

  const resetPrefs = useCallback(() => {
    saveReaderPrefs(DEFAULT_READER_PREFS)
    setPrefs(DEFAULT_READER_PREFS)
  }, [])

  return { prefs: prefs ?? DEFAULT_READER_PREFS, updatePrefs, resetPrefs }
}

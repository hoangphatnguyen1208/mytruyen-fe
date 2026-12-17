'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'

import {
  DEFAULT_READER_PREFS,
  applyReaderPaper,
  applyReaderTypography,
  clearReaderPrefs,
  effectiveFontSize,
  isReaderLightTheme,
  loadReaderState,
  normalizeReaderPrefs,
  resolveReaderTheme,
  saveReaderPrefs,
  splitReaderTheme,
  type ReaderPreferences,
  type ReaderTheme,
} from '@/lib/reader-preferences'

export const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The reader's display preferences, kept in step with <html> while the reader is open and
 * removed again when it closes. Light/dark/system mode is synced with next-themes for the
 * whole site, while paper tones (Sáng, Giấy, Dịu mắt) and typography stay scoped to chapters.
 */
export function useReaderPreferences() {
  const { theme: siteTheme, setTheme: setSiteTheme } = useTheme()
  // Null until read from storage; the bootstrap script has already applied the saved values.
  const [prefs, setPrefs] = useState<ReaderPreferences | null>(null)
  const [viewportWidth, setViewportWidth] = useState(0)
  const latest = useRef<ReaderPreferences>(DEFAULT_READER_PREFS)
  const setSiteThemeRef = useRef(setSiteTheme)
  setSiteThemeRef.current = setSiteTheme

  useIsomorphicLayoutEffect(() => {
    const { prefs: loaded, migratedSiteTheme } = loadReaderState()
    latest.current = loaded
    setPrefs(loaded)
    setViewportWidth(window.innerWidth)
    if (migratedSiteTheme) {
      setSiteThemeRef.current(migratedSiteTheme)
    }
  }, [])

  const current = prefs ?? DEFAULT_READER_PREFS
  const theme: ReaderTheme =
    prefs === null ? 'auto' : resolveReaderTheme(siteTheme, current.paper)

  // Typography and light paper tones apply before paint (CSS scopes paper tones to
  // html:not(.dark), so dark mode still covers the page until next-themes drops .dark).
  useIsomorphicLayoutEffect(() => {
    if (!prefs) return
    latest.current = prefs
    applyReaderTypography(prefs)
    if (isReaderLightTheme(theme)) {
      applyReaderPaper(theme)
    }
  }, [prefs, theme, viewportWidth])

  // Clearing a paper tone when moving to dark/auto happens in a passive effect so it runs in
  // the same flush as ThemeProvider's class swap, avoiding a single white frame before .dark.
  useEffect(() => {
    if (!prefs || isReaderLightTheme(theme)) return
    applyReaderPaper(theme)
  }, [prefs, theme])

  // Until the reader picks a size, it follows the window, so resizing it can change the size.
  const followsScreen = prefs !== null && prefs.fontSize === null
  useEffect(() => {
    if (!followsScreen) return
    let frame = 0
    const onResize = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => setViewportWidth(window.innerWidth))
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [followsScreen])

  // A layout cleanup, not a passive one: when one chapter page replaces another, it has to run
  // before the new reader applies its values, not after.
  useIsomorphicLayoutEffect(() => () => clearReaderPrefs(), [])

  const updatePrefs = useCallback((patch: Partial<ReaderPreferences>) => {
    const next = normalizeReaderPrefs({ ...latest.current, ...patch })
    latest.current = next
    saveReaderPrefs(next)
    setPrefs(next)
  }, [])

  const setReaderTheme = useCallback(
    (nextTheme: ReaderTheme) => {
      const { siteTheme: nextSiteTheme, paper } = splitReaderTheme(nextTheme)
      if (paper !== undefined) {
        const next = normalizeReaderPrefs({ ...latest.current, paper })
        latest.current = next
        saveReaderPrefs(next)
        setPrefs(next)
      }
      setSiteTheme(nextSiteTheme)
    },
    [setSiteTheme],
  )

  const resetPrefs = useCallback(() => {
    latest.current = DEFAULT_READER_PREFS
    saveReaderPrefs(DEFAULT_READER_PREFS)
    setPrefs(DEFAULT_READER_PREFS)
    setSiteTheme('system')
  }, [setSiteTheme])

  return {
    prefs: current,
    theme,
    /** The text size in use, whether picked by the reader or following the screen. */
    fontSize: effectiveFontSize(current, viewportWidth),
    updatePrefs,
    setReaderTheme,
    resetPrefs,
  }
}

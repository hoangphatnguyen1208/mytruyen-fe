/**
 * How the chapter reader looks: theme, type size, font, line spacing, column width and
 * alignment. The values live in localStorage and are applied to <html> as data attributes and
 * CSS variables, so the reader, its bars and its popovers all follow them through plain CSS
 * (see the reader rules in app/globals.css).
 *
 * This module has no 'use client' on purpose: the root layout imports READER_BOOTSTRAP_SCRIPT
 * as a plain string.
 */

export const READER_PREFS_STORAGE_KEY = 'mytruyen_reader_prefs'
/** Where the previous reader kept a named font size; read once so readers keep their size. */
const LEGACY_STORAGE_KEY = 'mytruyen_reading_prefs'
const LEGACY_FONT_SIZES: Record<string, number> = {
  small: 14,
  medium: 16,
  large: 18,
  xlarge: 20,
  xxlarge: 24,
  xxxlarge: 30,
}

export const READER_THEMES = ['auto', 'light', 'sepia', 'green', 'dark'] as const
export const READER_FONTS = ['serif', 'sans'] as const
export const READER_WIDTHS = ['narrow', 'normal', 'wide'] as const
export const READER_ALIGNS = ['left', 'justify'] as const
export const READER_LINE_HEIGHTS = [1.6, 1.8, 2] as const
export const READER_FONT_SIZE = { min: 14, max: 32 } as const

export type ReaderTheme = (typeof READER_THEMES)[number]
export type ReaderFont = (typeof READER_FONTS)[number]
export type ReaderWidth = (typeof READER_WIDTHS)[number]
export type ReaderAlign = (typeof READER_ALIGNS)[number]
export type ReaderLineHeight = (typeof READER_LINE_HEIGHTS)[number]

export interface ReaderPreferences {
  /** 'auto' follows the site's light or dark theme. */
  theme: ReaderTheme
  /** Body text size in CSS pixels. */
  fontSize: number
  lineHeight: ReaderLineHeight
  font: ReaderFont
  width: ReaderWidth
  align: ReaderAlign
}

export const DEFAULT_READER_PREFS: ReaderPreferences = {
  theme: 'auto',
  fontSize: 20,
  lineHeight: 1.8,
  font: 'serif',
  width: 'normal',
  align: 'left',
}

/** Text column widths. 42rem keeps a line near 65 characters at the default size. */
export const READER_WIDTH_VALUES: Record<ReaderWidth, string> = {
  narrow: '36rem',
  normal: '42rem',
  wide: '50rem',
}

/** Chapter pages: /truyen/{slug}/chuong/{index}. */
export const READER_PATH_PATTERN = /^\/truyen\/[^/]+\/chuong\/[^/]+\/?$/

function pick<T extends string | number>(
  options: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return options.includes(value as T) ? (value as T) : fallback
}

export function clampFontSize(size: number): number {
  return Math.min(
    READER_FONT_SIZE.max,
    Math.max(READER_FONT_SIZE.min, Math.round(size)),
  )
}

/** Turns whatever is stored (or nothing) into a complete, valid set of preferences. */
export function normalizeReaderPrefs(value: unknown): ReaderPreferences {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<
    string,
    unknown
  >
  const fontSize =
    typeof raw.fontSize === 'number' && Number.isFinite(raw.fontSize)
      ? clampFontSize(raw.fontSize)
      : DEFAULT_READER_PREFS.fontSize

  return {
    theme: pick(READER_THEMES, raw.theme, DEFAULT_READER_PREFS.theme),
    fontSize,
    lineHeight: pick(
      READER_LINE_HEIGHTS,
      raw.lineHeight,
      DEFAULT_READER_PREFS.lineHeight,
    ),
    font: pick(READER_FONTS, raw.font, DEFAULT_READER_PREFS.font),
    width: pick(READER_WIDTHS, raw.width, DEFAULT_READER_PREFS.width),
    align: pick(READER_ALIGNS, raw.align, DEFAULT_READER_PREFS.align),
  }
}

export function loadReaderPrefs(): ReaderPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_READER_PREFS
  }
  try {
    const stored = window.localStorage.getItem(READER_PREFS_STORAGE_KEY)
    if (stored) {
      return normalizeReaderPrefs(JSON.parse(stored))
    }
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    const legacySize = legacy
      ? LEGACY_FONT_SIZES[JSON.parse(legacy)?.fontSize]
      : undefined
    return legacySize
      ? { ...DEFAULT_READER_PREFS, fontSize: legacySize }
      : DEFAULT_READER_PREFS
  } catch {
    return DEFAULT_READER_PREFS
  }
}

export function saveReaderPrefs(prefs: ReaderPreferences): void {
  try {
    window.localStorage.setItem(READER_PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Private mode or a full storage: the choice still holds for this visit.
  }
}

export function applyReaderPrefs(
  prefs: ReaderPreferences,
  root: HTMLElement = document.documentElement,
): void {
  if (prefs.theme === 'auto') {
    delete root.dataset.readerTheme
  } else {
    root.dataset.readerTheme = prefs.theme
  }
  root.dataset.readerFont = prefs.font
  root.dataset.readerAlign = prefs.align
  root.style.setProperty('--reader-font-size', `${prefs.fontSize}px`)
  root.style.setProperty('--reader-line-height', String(prefs.lineHeight))
  root.style.setProperty('--reader-width', READER_WIDTH_VALUES[prefs.width])
}

export function clearReaderPrefs(
  root: HTMLElement = document.documentElement,
): void {
  delete root.dataset.readerTheme
  delete root.dataset.readerFont
  delete root.dataset.readerAlign
  root.style.removeProperty('--reader-font-size')
  root.style.removeProperty('--reader-line-height')
  root.style.removeProperty('--reader-width')
}

/**
 * Runs in <head> before the first paint, so opening a chapter directly starts in the reader's
 * theme and size instead of flashing the site theme first. Navigations inside the app are
 * covered by useReaderPreferences, which applies the same values in a layout effect.
 * It repeats normalizeReaderPrefs in plain ES5 because it cannot import anything.
 */
export const READER_BOOTSTRAP_SCRIPT = `(function(){try{
if(!${READER_PATH_PATTERN.toString()}.test(location.pathname))return;
var d=${JSON.stringify(DEFAULT_READER_PREFS)};
var p=JSON.parse(localStorage.getItem(${JSON.stringify(READER_PREFS_STORAGE_KEY)})||"null");
if(!p||typeof p!=="object"){var l=JSON.parse(localStorage.getItem(${JSON.stringify(LEGACY_STORAGE_KEY)})||"null");p={fontSize:l&&${JSON.stringify(LEGACY_FONT_SIZES)}[l.fontSize]};}
function o(list,v,f){return list.indexOf(v)>=0?v:f}
var r=document.documentElement;
var t=o(${JSON.stringify(READER_THEMES)},p.theme,d.theme);
if(t!=="auto")r.setAttribute("data-reader-theme",t);
r.setAttribute("data-reader-font",o(${JSON.stringify(READER_FONTS)},p.font,d.font));
r.setAttribute("data-reader-align",o(${JSON.stringify(READER_ALIGNS)},p.align,d.align));
var s=typeof p.fontSize==="number"&&isFinite(p.fontSize)?Math.min(${READER_FONT_SIZE.max},Math.max(${READER_FONT_SIZE.min},Math.round(p.fontSize))):d.fontSize;
r.style.setProperty("--reader-font-size",s+"px");
r.style.setProperty("--reader-line-height",String(o(${JSON.stringify(READER_LINE_HEIGHTS)},p.lineHeight,d.lineHeight)));
var w=${JSON.stringify(READER_WIDTH_VALUES)};
r.style.setProperty("--reader-width",w[o(${JSON.stringify(READER_WIDTHS)},p.width,d.width)]);
}catch(e){}})();`

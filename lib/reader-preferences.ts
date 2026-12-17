/**
 * How the chapter reader looks: paper tone, type size, font, line spacing, column width and
 * alignment. Light/dark/system mode is shared with the whole site via next-themes
 * (`localStorage.theme`); the reader only keeps its preferred light paper tone (`paper`) and
 * typography in localStorage, applied to <html> as data attributes and CSS variables while a
 * chapter page is open (see app/globals.css).
 *
 * This module has no 'use client' on purpose: the root layout imports READER_BOOTSTRAP_SCRIPT
 * as a plain string.
 */

export const SITE_THEME_STORAGE_KEY = 'theme'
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

export const READER_LIGHT_THEMES = ['light', 'sepia', 'green'] as const
export const READER_THEMES = ['auto', 'light', 'sepia', 'green', 'dark'] as const
export const READER_FONTS = ['serif', 'sans'] as const
export const READER_WIDTHS = ['narrow', 'normal', 'wide'] as const
export const READER_ALIGNS = ['left', 'justify'] as const
export const READER_LINE_HEIGHTS = [1.6, 1.8, 2] as const
export const READER_FONT_SIZE = { min: 14, max: 32 } as const

export type SiteTheme = 'system' | 'light' | 'dark'
export type ReaderLightTheme = (typeof READER_LIGHT_THEMES)[number]
export type ReaderTheme = (typeof READER_THEMES)[number]
export type ReaderFont = (typeof READER_FONTS)[number]
export type ReaderWidth = (typeof READER_WIDTHS)[number]
export type ReaderAlign = (typeof READER_ALIGNS)[number]
export type ReaderLineHeight = (typeof READER_LINE_HEIGHTS)[number]

export interface ReaderPreferences {
  /** Paper tone used on chapter pages when the site is in light mode. */
  paper: ReaderLightTheme
  /** Body text size in CSS pixels, or null to follow the screen width (see defaultFontSize). */
  fontSize: number | null
  lineHeight: ReaderLineHeight
  font: ReaderFont
  width: ReaderWidth
  align: ReaderAlign
}

export const DEFAULT_READER_PREFS: ReaderPreferences = {
  paper: 'light',
  fontSize: null,
  lineHeight: 1.8,
  font: 'serif',
  width: 'normal',
  align: 'left',
}

export function isReaderLightTheme(value: unknown): value is ReaderLightTheme {
  return (
    typeof value === 'string' &&
    (READER_LIGHT_THEMES as readonly string[]).includes(value)
  )
}

/**
 * Combines the site's light/dark/system setting with the reader's remembered paper tone into
 * the active swatch shown in the reader settings panel.
 */
export function resolveReaderTheme(
  siteTheme: string | undefined,
  paper: ReaderLightTheme,
): ReaderTheme {
  if (siteTheme === 'dark') return 'dark'
  if (siteTheme === 'light') return paper
  return 'auto'
}

/**
 * Turns a swatch picked in the reader into the site theme to set and (for light/paper tones)
 * the paper tone to remember. Picking 'dark' or 'auto' keeps the previously chosen paper tone
 * intact so switching back to light from the site header restores it.
 */
export function splitReaderTheme(theme: ReaderTheme): {
  siteTheme: SiteTheme
  paper?: ReaderLightTheme
} {
  if (theme === 'dark') return { siteTheme: 'dark' }
  if (theme === 'auto') return { siteTheme: 'system' }
  return { siteTheme: 'light', paper: theme }
}

/**
 * Text size used until the reader picks one: larger on wide laptop and desktop screens, so the
 * text fills them without lines getting too long to follow.
 */
const SCREEN_FONT_SIZES = [
  { minWidth: 2200, size: 26 },
  { minWidth: 1600, size: 24 },
  { minWidth: 1280, size: 22 },
]
const BASE_FONT_SIZE = 20

export function defaultFontSize(viewportWidth: number): number {
  return (
    SCREEN_FONT_SIZES.find((step) => viewportWidth >= step.minWidth)?.size ??
    BASE_FONT_SIZE
  )
}

export function effectiveFontSize(
  prefs: ReaderPreferences,
  viewportWidth: number = typeof window === 'undefined' ? 0 : window.innerWidth,
): number {
  return prefs.fontSize ?? defaultFontSize(viewportWidth)
}

/**
 * What each width setting means. `measure` caps the column at that many times the text size,
 * so a line keeps about the same number of characters (about 88 for "normal", near what
 * Vietnamese reading sites show) whatever the size. `gutter` is the side margin on phones,
 * where the column always fills the screen.
 */
export const READER_WIDTH_VALUES: Record<
  ReaderWidth,
  { measure: number; gutter: string }
> = {
  narrow: { measure: 36, gutter: '1.5rem' },
  normal: { measure: 46, gutter: '1rem' },
  wide: { measure: 56, gutter: '0.75rem' },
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
      : null
  const paper = isReaderLightTheme(raw.paper)
    ? raw.paper
    : isReaderLightTheme(raw.theme)
      ? raw.theme
      : DEFAULT_READER_PREFS.paper

  return {
    paper,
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

export interface LoadedReaderState {
  prefs: ReaderPreferences
  /** Set once when migrating an old reader-only `theme` choice into the shared site theme. */
  migratedSiteTheme?: SiteTheme
}

/**
 * Loads preferences from storage, migrating the older `theme` field once into `paper` +
 * shared `localStorage.theme` (without overwriting an explicit site-wide light/dark choice).
 */
export function loadReaderState(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window === 'undefined'
    ? null
    : window.localStorage,
): LoadedReaderState {
  if (!storage) {
    return { prefs: DEFAULT_READER_PREFS }
  }
  try {
    const stored = storage.getItem(READER_PREFS_STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      const prefs = normalizeReaderPrefs(parsed)
      if (
        parsed &&
        typeof parsed === 'object' &&
        !('paper' in parsed) &&
        typeof (parsed as Record<string, unknown>).theme === 'string'
      ) {
        const legacyTheme = (parsed as Record<string, unknown>).theme as string
        const currentSite = storage.getItem(SITE_THEME_STORAGE_KEY)
        let migratedSiteTheme: SiteTheme | undefined
        if (!currentSite || currentSite === 'system') {
          if (legacyTheme === 'dark') {
            migratedSiteTheme = 'dark'
          } else if (isReaderLightTheme(legacyTheme)) {
            migratedSiteTheme = 'light'
          }
        }
        try {
          storage.setItem(READER_PREFS_STORAGE_KEY, JSON.stringify(prefs))
          if (migratedSiteTheme) {
            storage.setItem(SITE_THEME_STORAGE_KEY, migratedSiteTheme)
          }
        } catch {
          // Storage may be read-only; the in-memory values still apply.
        }
        return { prefs, migratedSiteTheme }
      }
      return { prefs }
    }
    const legacy = storage.getItem(LEGACY_STORAGE_KEY)
    const legacySize = legacy
      ? LEGACY_FONT_SIZES[JSON.parse(legacy)?.fontSize]
      : undefined
    return {
      prefs: legacySize
        ? { ...DEFAULT_READER_PREFS, fontSize: legacySize }
        : DEFAULT_READER_PREFS,
    }
  } catch {
    return { prefs: DEFAULT_READER_PREFS }
  }
}

export function loadReaderPrefs(): ReaderPreferences {
  return loadReaderState().prefs
}

export function saveReaderPrefs(prefs: ReaderPreferences): void {
  try {
    window.localStorage.setItem(READER_PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Private mode or a full storage: the choice still holds for this visit.
  }
}

export function applyReaderTypography(
  prefs: ReaderPreferences,
  root: HTMLElement = document.documentElement,
): void {
  root.dataset.readerFont = prefs.font
  root.dataset.readerAlign = prefs.align
  root.style.setProperty('--reader-font-size', `${effectiveFontSize(prefs)}px`)
  root.style.setProperty('--reader-line-height', String(prefs.lineHeight))
  root.style.setProperty(
    '--reader-measure',
    String(READER_WIDTH_VALUES[prefs.width].measure),
  )
  root.style.setProperty('--reader-gutter', READER_WIDTH_VALUES[prefs.width].gutter)
}

export function applyReaderPaper(
  readerTheme: ReaderTheme,
  root: HTMLElement = document.documentElement,
): void {
  if (isReaderLightTheme(readerTheme)) {
    root.dataset.readerTheme = readerTheme
  } else {
    delete root.dataset.readerTheme
  }
}

export function applyReaderPrefs(
  prefs: ReaderPreferences,
  readerTheme: ReaderTheme = 'auto',
  root: HTMLElement = document.documentElement,
): void {
  applyReaderPaper(readerTheme, root)
  applyReaderTypography(prefs, root)
}

export function clearReaderPrefs(
  root: HTMLElement = document.documentElement,
): void {
  delete root.dataset.readerTheme
  delete root.dataset.readerFont
  delete root.dataset.readerAlign
  root.style.removeProperty('--reader-font-size')
  root.style.removeProperty('--reader-line-height')
  root.style.removeProperty('--reader-measure')
  root.style.removeProperty('--reader-gutter')
}

/**
 * Runs in <head> before next-themes' inline script and before the first paint, so opening a
 * chapter directly starts in the reader's paper tone (when the site is light) and text size
 * instead of flashing first. Also migrates an old reader-only `theme` value before next-themes
 * reads `localStorage.theme`.
 * It repeats loadReaderState/normalizeReaderPrefs in plain ES5 because it cannot import anything.
 */
export const READER_BOOTSTRAP_SCRIPT = `(function(){try{
if(!${READER_PATH_PATTERN.toString()}.test(location.pathname))return;
var d=${JSON.stringify(DEFAULT_READER_PREFS)};
var lts=${JSON.stringify(READER_LIGHT_THEMES)};
var p=JSON.parse(localStorage.getItem(${JSON.stringify(READER_PREFS_STORAGE_KEY)})||"null");
var st=localStorage.getItem(${JSON.stringify(SITE_THEME_STORAGE_KEY)});
function o(list,v,f){return list.indexOf(v)>=0?v:f}
if(p&&typeof p==="object"){
if(!("paper" in p)&&typeof p.theme==="string"){
var lt=o(lts,p.theme,d.paper);
if(!st||st==="system"){
if(p.theme==="dark"){st="dark";try{localStorage.setItem(${JSON.stringify(SITE_THEME_STORAGE_KEY)},"dark")}catch(e){}}
else if(lts.indexOf(p.theme)>=0){st="light";try{localStorage.setItem(${JSON.stringify(SITE_THEME_STORAGE_KEY)},"light")}catch(e){}}
}
p.paper=lt;delete p.theme;
try{localStorage.setItem(${JSON.stringify(READER_PREFS_STORAGE_KEY)},JSON.stringify(p))}catch(e){}
}
}else{
var l=JSON.parse(localStorage.getItem(${JSON.stringify(LEGACY_STORAGE_KEY)})||"null");
p={fontSize:l&&${JSON.stringify(LEGACY_FONT_SIZES)}[l.fontSize]};
}
var r=document.documentElement;
if(st==="light")r.setAttribute("data-reader-theme",o(lts,p.paper,d.paper));
r.setAttribute("data-reader-font",o(${JSON.stringify(READER_FONTS)},p.font,d.font));
r.setAttribute("data-reader-align",o(${JSON.stringify(READER_ALIGNS)},p.align,d.align));
var s=${BASE_FONT_SIZE},z=${JSON.stringify(SCREEN_FONT_SIZES)};
for(var i=0;i<z.length;i++){if(innerWidth>=z[i].minWidth){s=z[i].size;break}}
if(typeof p.fontSize==="number"&&isFinite(p.fontSize))s=Math.min(${READER_FONT_SIZE.max},Math.max(${READER_FONT_SIZE.min},Math.round(p.fontSize)));
r.style.setProperty("--reader-font-size",s+"px");
r.style.setProperty("--reader-line-height",String(o(${JSON.stringify(READER_LINE_HEIGHTS)},p.lineHeight,d.lineHeight)));
var w=${JSON.stringify(READER_WIDTH_VALUES)}[o(${JSON.stringify(READER_WIDTHS)},p.width,d.width)];
r.style.setProperty("--reader-measure",String(w.measure));
r.style.setProperty("--reader-gutter",w.gutter);
}catch(e){}})();`

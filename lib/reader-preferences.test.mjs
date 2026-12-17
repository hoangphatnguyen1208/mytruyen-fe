import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

import {
  DEFAULT_READER_PREFS,
  READER_BOOTSTRAP_SCRIPT,
  READER_PREFS_STORAGE_KEY,
  SITE_THEME_STORAGE_KEY,
  loadReaderState,
  normalizeReaderPrefs,
  resolveReaderTheme,
  splitReaderTheme,
} from './reader-preferences.ts'

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      map.set(key, String(value))
    },
    dump() {
      return Object.fromEntries(map.entries())
    },
  }
}

function runBootstrap({ pathname, storage, innerWidth = 1280 }) {
  const attrs = {}
  const props = {}
  const sandbox = {
    location: { pathname },
    localStorage: storage,
    innerWidth,
    document: {
      documentElement: {
        setAttribute(k, v) {
          attrs[k] = v
        },
        style: {
          setProperty(k, v) {
            props[k] = v
          },
        },
      },
    },
  }
  vm.runInNewContext(READER_BOOTSTRAP_SCRIPT, sandbox)
  return { attrs, props }
}

test('resolveReaderTheme and splitReaderTheme keep paper tone across dark/light round-trips', () => {
  // User picks Giấy -> site becomes light, paper becomes sepia
  assert.deepEqual(splitReaderTheme('sepia'), { siteTheme: 'light', paper: 'sepia' })
  assert.equal(resolveReaderTheme('light', 'sepia'), 'sepia')

  // Header or reader switches to Tối -> site becomes dark, paper is NOT overwritten
  assert.deepEqual(splitReaderTheme('dark'), { siteTheme: 'dark' })
  assert.equal(resolveReaderTheme('dark', 'sepia'), 'dark')

  // Header switches back to Sáng -> reader restores sepia
  assert.equal(resolveReaderTheme('light', 'sepia'), 'sepia')

  // Auto / system follows OS and does not overwrite paper
  assert.deepEqual(splitReaderTheme('auto'), { siteTheme: 'system' })
  assert.equal(resolveReaderTheme('system', 'sepia'), 'auto')
  assert.equal(resolveReaderTheme(undefined, 'sepia'), 'auto')
})

test('loadReaderState migrates legacy reader theme once without overwriting explicit site choice', () => {
  // Legacy sepia with default system site theme -> site becomes light, paper becomes sepia
  const s1 = createMemoryStorage({
    [SITE_THEME_STORAGE_KEY]: 'system',
    [READER_PREFS_STORAGE_KEY]: JSON.stringify({
      theme: 'sepia',
      fontSize: 22,
      lineHeight: 1.8,
      font: 'serif',
      width: 'normal',
      align: 'left',
    }),
  })
  const r1 = loadReaderState(s1)
  assert.equal(r1.prefs.paper, 'sepia')
  assert.equal(r1.migratedSiteTheme, 'light')
  assert.equal(s1.getItem(SITE_THEME_STORAGE_KEY), 'light')
  assert.equal('theme' in JSON.parse(s1.getItem(READER_PREFS_STORAGE_KEY)), false)
  // Second load does not re-migrate
  const r1Again = loadReaderState(s1)
  assert.equal(r1Again.migratedSiteTheme, undefined)

  // Legacy dark with unset site theme -> site becomes dark, paper defaults to light
  const s2 = createMemoryStorage({
    [READER_PREFS_STORAGE_KEY]: JSON.stringify({ theme: 'dark', fontSize: null }),
  })
  const r2 = loadReaderState(s2)
  assert.equal(r2.prefs.paper, 'light')
  assert.equal(r2.migratedSiteTheme, 'dark')
  assert.equal(s2.getItem(SITE_THEME_STORAGE_KEY), 'dark')

  // Legacy sepia when user already chose dark on site -> keep dark site, remember sepia paper
  const s3 = createMemoryStorage({
    [SITE_THEME_STORAGE_KEY]: 'dark',
    [READER_PREFS_STORAGE_KEY]: JSON.stringify({ theme: 'sepia' }),
  })
  const r3 = loadReaderState(s3)
  assert.equal(r3.prefs.paper, 'sepia')
  assert.equal(r3.migratedSiteTheme, undefined)
  assert.equal(s3.getItem(SITE_THEME_STORAGE_KEY), 'dark')
})

test('normalizeReaderPrefs falls back cleanly on invalid input', () => {
  assert.deepEqual(normalizeReaderPrefs(null), DEFAULT_READER_PREFS)
  assert.equal(normalizeReaderPrefs({ paper: 'green' }).paper, 'green')
  assert.equal(normalizeReaderPrefs({ paper: 'invalid', theme: 'sepia' }).paper, 'sepia')
  assert.equal(normalizeReaderPrefs({ theme: 'dark' }).paper, 'light')
})

test('READER_BOOTSTRAP_SCRIPT applies paper only in light mode and migrates legacy storage', () => {
  // Non-chapter page: untouched
  const nonChapter = runBootstrap({
    pathname: '/truyen/foo',
    storage: createMemoryStorage({
      [SITE_THEME_STORAGE_KEY]: 'light',
      [READER_PREFS_STORAGE_KEY]: JSON.stringify({ paper: 'sepia' }),
    }),
  })
  assert.deepEqual(nonChapter.attrs, {})
  assert.deepEqual(nonChapter.props, {})

  // Chapter page in light mode with sepia paper
  const lightSepia = runBootstrap({
    pathname: '/truyen/foo/chuong/1',
    storage: createMemoryStorage({
      [SITE_THEME_STORAGE_KEY]: 'light',
      [READER_PREFS_STORAGE_KEY]: JSON.stringify({
        paper: 'sepia',
        fontSize: 24,
        width: 'wide',
      }),
    }),
  })
  assert.equal(lightSepia.attrs['data-reader-theme'], 'sepia')
  assert.equal(lightSepia.attrs['data-reader-width'], 'wide')
  assert.equal(lightSepia.props['--reader-font-size'], '24px')

  // Chapter page in dark mode with remembered sepia paper -> does not set data-reader-theme
  const darkSepia = runBootstrap({
    pathname: '/truyen/foo/chuong/1',
    storage: createMemoryStorage({
      [SITE_THEME_STORAGE_KEY]: 'dark',
      [READER_PREFS_STORAGE_KEY]: JSON.stringify({ paper: 'sepia' }),
    }),
  })
  assert.equal(darkSepia.attrs['data-reader-theme'], undefined)

  // Chapter page migrating legacy sepia before next-themes runs
  const legacyStorage = createMemoryStorage({
    [SITE_THEME_STORAGE_KEY]: 'system',
    [READER_PREFS_STORAGE_KEY]: JSON.stringify({ theme: 'sepia', fontSize: 24 }),
  })
  const migrated = runBootstrap({
    pathname: '/truyen/foo/chuong/1',
    storage: legacyStorage,
  })
  assert.equal(legacyStorage.getItem(SITE_THEME_STORAGE_KEY), 'light')
  assert.equal(migrated.attrs['data-reader-theme'], 'sepia')
  assert.equal(JSON.parse(legacyStorage.getItem(READER_PREFS_STORAGE_KEY)).paper, 'sepia')
})

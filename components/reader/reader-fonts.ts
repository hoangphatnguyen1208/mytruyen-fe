import { Literata } from 'next/font/google'

/**
 * Serif face for chapter text. Literata was drawn for long reading on screens and has full
 * Vietnamese coverage. Fetched at build time and served with the site, like Inter.
 */
export const readerSerif = Literata({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
  variable: '--font-reader-serif',
})

// robots.txt only works on crawlers that choose to obey it. These rules back it up.

const AUTOMATED =
  /(?<!cu)bot\b|crawl|spider|slurp|scrap|headless|phantomjs|python|aiohttp|httpx|curl\/|wget|go-http-client|java\/|okhttp|axios|node-fetch|libwww|meta-external|cohere-ai|anthropic|perplexity|petalsearch/i

// Link previews when someone shares a page.
const LINK_PREVIEW =
  /facebookexternalhit|facebot|twitterbot|discordbot|telegrambot|slackbot|linkedinbot|whatsapp|zalo/i

const SEARCH_ENGINE = /googlebot|google-inspectiontool|bingbot|duckduckbot|coc_?cocbot/i

const CHAPTER_PATH = /^\/truyen\/[^/]+\/(chuong|chapter)(\/|$)/

/**
 * Whether to refuse a request. Search engines may read everything except chapters:
 * there are millions of them and they all show the same demo text.
 */
export function isBlockedCrawler(userAgent: string | null, path: string) {
  const onChapter = CHAPTER_PATH.test(path)
  if (!userAgent?.trim()) return onChapter
  if (LINK_PREVIEW.test(userAgent)) return false
  if (SEARCH_ENGINE.test(userAgent)) return onChapter
  return AUTOMATED.test(userAgent)
}

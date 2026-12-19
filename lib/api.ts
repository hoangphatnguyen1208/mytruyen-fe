import {
  AiSearchResult,
  BookCheckUpdateResult,
  Genre,
  LatestStory,
  Story,
  ChapterDetail,
  ChapterListPage,
  ChapterSourceContent,
  Comment,
  SearchResponse,
  SearchResult,
  PaginatedResponse,
  Banner,
} from '@/types/api'
import { apiCache } from './cache'
import { applyMiddleware, withLogging } from './middleware'
import { retry } from './retry'
import { API_BASE_URL_V1 } from './config'

/**
 * Check if a string is a YouTube URL
 */
export function isYouTubeUrl(url: string): boolean {
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  return youtubeRegex.test(url.trim())
}

/**
 * Extract YouTube video ID from URL
 */
export function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  return match ? match[1] : null
}

// Create a fetch function with middleware applied
const fetchWithMiddleware = applyMiddleware([withLogging])

export const api = {
  genre: {
    list: async (): Promise<Genre[]> => {
      const cached = apiCache.get<Genre[]>('genres')
      if (cached) return cached
      const res = await fetchWithMiddleware(`${API_BASE_URL_V1}/genres`, {
        next: { revalidate: 24 * 60 * 60 },
      })
      if (!res.ok) throw new Error(`Loading genres failed: ${res.status}`)
      const genres: Genre[] = (await res.json()).data
      apiCache.set('genres', genres, 60 * 60 * 1000)
      return genres
    },
  },

  book: {
    /** The ten stories that got a chapter most recently. */
    latest: async (): Promise<LatestStory[]> => {
      const res = await fetchWithMiddleware(`${API_BASE_URL_V1}/books/latest`)
      if (!res.ok) {
        throw new Error(`Loading latest stories failed: ${res.status}`)
      }
      return (await res.json()).data
    },

    /**
     * One page of stories. The query holds the filters of GET /books.
     */
    browse: async (query: string): Promise<PaginatedResponse<Story>> => {
      const cacheKey = `books_${query}`
      const cached = apiCache.get<PaginatedResponse<Story>>(cacheKey)
      if (cached) return cached
      const res = await fetchWithMiddleware(`${API_BASE_URL_V1}/books?${query}`)
      if (!res.ok) throw new Error(`Loading stories failed: ${res.status}`)
      const { data, pagination } = await res.json()
      const result = { data, pagination }
      apiCache.set(cacheKey, result, 60 * 1000)
      return result
    },

    /**
     * Get list books
     * @param page Page number (starting from 1)
     * @param limit Number of items per page
     * @param sort Sorting field, e.g. "chapter_per_week" or "-chapter_per_week"
     * @param status Optional status filter (e.g. 1 for completed, 0 for ongoing)
     */
    getList: async (params: { page: number; limit: number, sort: string, status?: number }): Promise<PaginatedResponse<Story>> => {
      try {
        const { page, limit, sort, status } = params

        // Check cache first
        const cacheKey = `books_page_${params.page}_limit_${params.limit}_sort_${params.sort}` + (params.status !== undefined ? `_status_${params.status}` : '')
        const cachedResponse = apiCache.get<PaginatedResponse<Story>>(cacheKey)
        if (cachedResponse) {
          return cachedResponse
        }
        
        // Using local API route to fetch books with pagination and sorting
        const res = await fetchWithMiddleware(
          `${API_BASE_URL_V1}/books?page=${page}&limit=${limit}&sort=${sort}` + (status !== undefined ? `&status=${status}` : ''),
        )
        const data = await res.json()
        return {
          data: data.data,
          pagination: data.pagination 
        }
      } catch (error) {
        console.error('Error fetching books with params:', params, error)
        return { data: [], pagination: { page: 1, size: 0, total_items: 0, total_pages: 0 } }
      }
    },


    /**
     * Get a story by its slug
     */
    getBySlug: async (
      slug: string,
      options?: { fresh?: boolean },
    ): Promise<Story | null> => {
      try {
        const cacheKey = `story_${slug}`

        if (!options?.fresh) {
          const cachedStory = apiCache.get<Story>(cacheKey)
          if (cachedStory) {
            return cachedStory
          }
        }
        const res = await fetchWithMiddleware(
          `${API_BASE_URL_V1}/books/slug/${slug}`,
          options?.fresh ? { cache: 'no-store' } : undefined,
        )
        const data = await res.json()
        const book = data.data || null

        if (book && !options?.fresh) {
          apiCache.set(cacheKey, book, 10 * 60 * 1000)
        }

        return book
      } catch (error) {
        console.error('Error fetching story:', error)
        return null
      }
    },

    /**
     * Trigger a backend update check against the upstream source (browser-side call).
     */
    checkUpdate: async (
      bookId: number | string,
      slug?: string,
    ): Promise<BookCheckUpdateResult> => {
      const res = await fetch(`${API_BASE_URL_V1}/books/id/${bookId}/check-update`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
      })
      const payload = await res.json().catch(() => null)
      if (!res.ok || !payload?.data) {
        throw new Error(
          payload?.message || `Không thể kiểm tra cập nhật (HTTP ${res.status})`,
        )
      }
      const result = payload.data as BookCheckUpdateResult
      if (slug) {
        apiCache.invalidate(`story_${slug}`)
      }
      apiCache.invalidate(`book_${bookId}`)
      if (result.added_chapters > 0) {
        apiCache.invalidatePaginatedResource(bookId)
        apiCache.invalidateByPrefix(`chapter_source_${bookId}_`)
      }
      return result
    },

    /**
     * Get a story by its ID
     */
    getById: async (bookId: string): Promise<Story | null> => {
      try {
        const cacheKey = `book_${bookId}`

        // Check cache first
        const cachedBook = apiCache.get<Story>(cacheKey)
        if (cachedBook) {
          return cachedBook
        }

        const res = await fetch(`${API_BASE_URL_V1}/books/id/${bookId}`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.METRUYEN_TOKEN}`,
          },
          next: { revalidate: 300 },
        })

        if (!res.ok) {
          throw new Error('Failed to fetch book')
        }

        const data = await res.json()
        const book = data.data || null

        // Cache the response for 10 minutes
        if (book) {
          apiCache.set(cacheKey, book, 10 * 60 * 1000)
        }

        return book
      } catch (error) {
        console.error('Error fetching book:', error)
        return null
      }
    },

    /**
     * Get chapters for a story
     */ getChapters: async (
      storyId: number | string,
    ): Promise<ChapterDetail[]> => {
      try {
        const cacheKey = `chapters_${storyId}`

        // Check cache first
        const cachedChapters = apiCache.get<ChapterDetail[]>(cacheKey)
        if (cachedChapters) {
          return cachedChapters
        }

        const res = await fetch(`${API_BASE_URL_V1}/chapters/id/${storyId}`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.METRUYEN_TOKEN}`,
          },
          next: { revalidate: 300 },
        })
        const data = await res.json()
        console.log('Chapters data', data)
        const chapters = data.data || []

        // Cache the response for 5 minutes
        // apiCache.set(cacheKey, chapters, 5 * 60 * 1000)

        return chapters
      } catch (error) {
        console.error('Error fetching chapters:', error)
        return []
      }
    },

    /**
     * Get chapters for a story with pagination
     */
    getPaginatedChapters: async (
      storyId: number | string,
      page: number = 1,
      limit: number = 30,
      sort: 'index' | '-index' = '-index',
      searchTerm: string = '',
    ): Promise<{
      chapters: ChapterDetail[]
      total: number
      page: number
      totalPages: number
    }> => {
      try {
        const cacheKey = `chapters_paginated_${storyId}_${page}_${limit}_${sort}_${searchTerm}`

        // Check cache first
        const cachedResponse = apiCache.get<{
          chapters: ChapterDetail[]
          total: number
          page: number
          totalPages: number
        }>(cacheKey)

        if (cachedResponse) {
          return cachedResponse
        }

        const queryParams = new URLSearchParams({
          limit: String(limit),
          page: String(page),
          sort: sort,
        })

        if (searchTerm.trim()) {
          queryParams.set('search', searchTerm.trim())
        }

        const res = await fetch(
          `${API_BASE_URL_V1}/chapters/id/${storyId}?${queryParams.toString()}`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.METRUYEN_TOKEN}`,
            },
            next: { revalidate: 300 },
          },
        )

        if (!res.ok) {
          throw new Error('Failed to fetch paginated chapters')
        }

        const payload = await res.json()


        const result = {
          chapters: payload.data || [],
          total: payload.pagination?.total_items ?? 0,
          page: payload.pagination?.page ?? page,
          totalPages: payload.pagination?.total_pages ?? 0,
        }

        // Cache the response for 5 minutes
        apiCache.set(cacheKey, result, 5 * 60 * 1000)

        return result
      } catch (error) {
        console.error('Error fetching paginated chapters:', error)
        return {
          chapters: [],
          total: 0,
          page: page,
          totalPages: 0,
        }
      }
    },
  },
  chapter: {
    /**
     * One page of a story's chapter list, for the reader's table of contents (browser-side).
     * Sends no Authorization or Content-Type header, so the browser skips the CORS preflight.
     */
    list: async (
      bookId: number | string,
      options: {
        page?: number
        limit?: number
        sort?: 'index' | '-index'
        signal?: AbortSignal
      } = {},
    ): Promise<ChapterListPage> => {
      const { page = 1, limit = 50, sort = 'index', signal } = options
      const cacheKey = `chapter_list_${bookId}_${page}_${limit}_${sort}`
      const cached = apiCache.get<ChapterListPage>(cacheKey)
      if (cached) {
        return cached
      }

      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort,
      })
      const res = await fetch(
        `${API_BASE_URL_V1}/chapters/id/${bookId}?${query.toString()}`,
        { headers: { Accept: 'application/json' }, signal },
      )
      if (!res.ok) {
        throw new Error(`Không thể tải mục lục (HTTP ${res.status})`)
      }

      const payload = await res.json()
      const result: ChapterListPage = {
        chapters: payload?.data ?? [],
        page: payload?.pagination?.page ?? page,
        total: payload?.pagination?.total_items ?? 0,
        totalPages: payload?.pagination?.total_pages ?? 0,
      }
      apiCache.set(cacheKey, result, 5 * 60 * 1000)
      return result
    },

    /**
     * Fetch raw encrypted chapter payload directly from mytruyen-be (browser-side only).
     * Decryption happens strictly in the client browser via lib/chapter-crypto.ts.
     */
    getSourceContent: async (
      bookId: number | string,
      chapterIndex: number | string,
      options?: { signal?: AbortSignal; bypassCache?: boolean },
    ): Promise<ChapterSourceContent | null> => {
      const cacheKey = `chapter_source_${bookId}_${chapterIndex}`
      if (!options?.bypassCache) {
        const cached = apiCache.get<ChapterSourceContent>(cacheKey)
        if (cached) {
          return cached
        }
      }

      const res = await fetch(
        `${API_BASE_URL_V1}/chapters/source-content/id/${bookId}/${chapterIndex}`,
        {
          headers: {
            Accept: 'application/json',
          },
          signal: options?.signal,
        },
      )

      if (res.status === 404) {
        return null
      }
      if (!res.ok) {
        throw new Error(`Không thể tải nội dung chương (HTTP ${res.status})`)
      }

      const payload = await res.json()
      const chapterData = (payload?.data ?? null) as ChapterSourceContent | null
      if (chapterData) {
        apiCache.set(cacheKey, chapterData, 10 * 60 * 1000)
      }
      return chapterData
    },

    /**
     * Get a chapter by its ID
     */
    getById: async (
      slug: string,
      chapterId: string | number,
    ): Promise<string> => {
      try {
        const cacheKey = `chapter_${slug}_${chapterId}`

        // Check cache first
        const cachedChapter = apiCache.get<string>(cacheKey)
        if (cachedChapter) {
          return cachedChapter
        } // Using local API for chapter content
        const res = await fetchWithMiddleware(
          `/api/stories/${slug}/chapter/${chapterId}`,
        )
        const chapterText = await res.text()

        // Cache the response for 10 minutes
        apiCache.set(cacheKey, chapterText, 10 * 60 * 1000)

        return chapterText
      } catch (error) {
        console.error('Error fetching chapter:', error)
        return ''
      }
    },

    /**
     * Check for updates to a chapter's content
     * Returns true if the content has been updated since the last fetch
     */
    checkForUpdates: async (
      slug: string,
      chapterId: string | number,
    ): Promise<{ hasUpdates: boolean; updatedContent?: string }> => {
      try {
        const cacheKey = `chapter_${slug}_${chapterId}`

        // Get the current timestamp for ETag/If-Modified-Since headers
        const cachedChapterData = apiCache.getWithMetadata<string>(cacheKey)

        // If we don't have cached data, there's nothing to compare
        if (!cachedChapterData) {
          return { hasUpdates: false }
        }

        // Check if the content has been updated
        const res = await fetchWithMiddleware(
          `/api/stories/${slug}/chapter/${chapterId}/check-updates`,
          {
            headers: {
              'If-Modified-Since': new Date(
                cachedChapterData.timestamp,
              ).toUTCString(),
            },
          },
        )

        // If server returns 304 Not Modified, no updates available
        if (res.status === 304) {
          return { hasUpdates: false }
        }

        // If we get here, content has been updated
        const updatedContent = await res.text()

        // Update the cache with the new content
        apiCache.set(cacheKey, updatedContent, 10 * 60 * 1000)

        return {
          hasUpdates: true,
          updatedContent,
        }
      } catch (error) {
        console.error('Error checking for chapter updates:', error)
        return { hasUpdates: false }
      }
    },

    /**
     * Get chapter navigation information (previous and next chapters)
     */
    getNavigation: async (
      storyId: number | string,
      currentChapterId: number,
    ): Promise<{
      prev: ChapterDetail | null
      next: ChapterDetail | null
    }> => {
      try {
        const chapters = await api.book.getChapters(storyId)

        // Sort chapters by index
        const sortedChapters = [...chapters].sort((a, b) => a.index - b.index)

        // Find current chapter index in the sorted array
        const currentIndex = sortedChapters.findIndex(
          (c) => c.index === currentChapterId,
        )

        // If chapter not found, return null for both
        if (currentIndex === -1) {
          return { prev: null, next: null }
        }

        const prevChapter =
          currentIndex > 0 ? sortedChapters[currentIndex - 1] : null
        const nextChapter =
          currentIndex < sortedChapters.length - 1
            ? sortedChapters[currentIndex + 1]
            : null

        return {
          prev: prevChapter,
          next: nextChapter,
        }
      } catch (error) {
        console.error('Error fetching chapter navigation:', error)
        return { prev: null, next: null }
      }
    },
  },

  search: {
    /**
     * Search content by query text using vector search
     */
    content: async (queryText: string): Promise<SearchResult[]> => {
      try {
        const cacheKey = `search_content_${queryText}`

        // For search queries, use a shorter cache time
        const cachedResults = apiCache.get<SearchResult[]>(cacheKey)
        if (cachedResults) {
          return cachedResults
        }

        const url = `${API_BASE_URL_V1}/search?query_text=${encodeURIComponent(queryText)}`
        const res = await fetch(url)
        const data: SearchResponse = await res.json()

        if (!data.success) {
          throw new Error(data.message || 'Search failed')
        }

        const results = data.data || []

        // Cache search results for 3 minutes
        apiCache.set(cacheKey, results, 3 * 60 * 1000)

        return results
      } catch (error) {
        console.error('Error searching content:', error)
        return []
      }
    },

    /**
     * Find stories by title, or by what the story is about
     */
    books: async (
      by: 'title' | 'meaning',
      query: string,
      page = 1,
      limit = 20,
    ): Promise<PaginatedResponse<Story>> => {
      const route = by === 'title' ? 'title' : 'embedding'
      const cacheKey = `search_${route}_${query}_${page}_${limit}`
      const cached = apiCache.get<PaginatedResponse<Story>>(cacheKey)
      if (cached) return cached

      const params = new URLSearchParams({
        query,
        page: String(page),
        limit: String(limit),
      })
      const res = await fetchWithMiddleware(
        `${API_BASE_URL_V1}/search/${route}?${params}`,
      )
      if (!res.ok) throw new Error(`Search failed: ${res.status}`)
      const { data, pagination } = await res.json()
      const result = { data, pagination }
      apiCache.set(cacheKey, result, 3 * 60 * 1000)
      return result
    },

    /**
     * Summarize what the web says about a described story, with sources. Takes up to 40 seconds.
     */
    ai: async (
      query: string,
      signal?: AbortSignal,
    ): Promise<AiSearchResult> => {
      const cacheKey = `search_ai_${query}`
      const cached = apiCache.get<AiSearchResult>(cacheKey)
      if (cached) return cached

      const res = await fetchWithMiddleware(`${API_BASE_URL_V1}/search/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, mode: 'overview' }),
        signal,
      })
      if (!res.ok) throw new Error(`AI search failed: ${res.status}`)
      const result: AiSearchResult = await res.json()
      // Every answer uses part of a small daily quota, so keep empty ones too.
      apiCache.set(cacheKey, result, 30 * 60 * 1000)
      return result
    },

    /**
     * Search stories by keyword (legacy method)
     */
    meili: async (keyword: string, page = 1, limit = 5): Promise<Story[]> => {
      try {
        const cacheKey = `search_${keyword}_${page}_${limit}`

        // For search queries, use a shorter cache time
        const cachedResults = apiCache.get<Story[]>(cacheKey)
        if (cachedResults) {
          return cachedResults
        }
        const res = await fetchWithMiddleware(
          `${API_BASE_URL_V1}/search/meili?query=${encodeURIComponent(keyword)}&page=${page}&limit=${limit}`,
        )
        const data = await res.json()
        const results = data.data || []

        // Cache search results for 3 minutes
        apiCache.set(cacheKey, results, 3 * 60 * 1000)

        return results
      } catch (error) {
        console.error('Error searching stories:', error)
        return []
      }
    },

    /**
     * Search using audio file
     */
    audio: async (
      audioFile: File,
      language: string = 'vi',
    ): Promise<SearchResult[]> => {
      try {
        const formData = new FormData()
        formData.append('audio_file', audioFile)
        formData.append('language', language)

        const res = await fetch('/api/v1/search/audio', {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}))
          throw new Error(errorData.message || 'Audio search failed')
        }

        const data = await res.json()

        if (!data.success && data.message !== 'Success') {
          throw new Error(data.message || 'Audio search failed')
        }

        return data.data || []
      } catch (error) {
        console.error('Error searching with audio:', error)
        throw error
      }
    },

    /**
     * Search stories by YouTube URL
     */
    youtube: async (youtubeUrl: string): Promise<SearchResult[]> => {
      try {
        const cacheKey = `search_youtube_${youtubeUrl}`

        // Check cache first
        const cachedResults = apiCache.get<SearchResult[]>(cacheKey)
        if (cachedResults) {
          return cachedResults
        }

        const res = await fetch(`${API_BASE_URL_V1}/search/youtube`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ url: youtubeUrl }),
        })

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}))
          throw new Error(errorData.message || 'YouTube search failed')
        }

        const data: SearchResponse = await res.json()

        if (!data.success) {
          throw new Error(data.message || 'YouTube search failed')
        }

        const results = data.data || []

        // Cache search results for 5 minutes
        apiCache.set(cacheKey, results, 5 * 60 * 1000)

        return results
      } catch (error) {
        console.error('Error searching with YouTube URL:', error)
        throw error
      }
    },
  },

  comment: {
    /**
     * Get comments for a story or chapter
     */
    getAll: async (storyId: number, chapterId?: number): Promise<Comment[]> => {
      try {
        const cacheKey = `comments_${storyId}_${chapterId || 'story'}`

        // Check cache first
        const cachedComments = apiCache.get<Comment[]>(cacheKey)
        if (cachedComments) {
          return cachedComments
        }
        const url = chapterId
          ? `/api/comments?storyId=${storyId}&chapterId=${chapterId}`
          : `/api/comments?storyId=${storyId}`

        const res = await fetchWithMiddleware(url)
        const data = await res.json()
        const comments = data.data || []

        // Cache for 5 minutes
        apiCache.set(cacheKey, comments, 5 * 60 * 1000)

        return comments
      } catch (error) {
        console.error('Error fetching comments:', error)
        return []
      }
    },

    /**
     * Create a new comment
     */
    create: async (comment: {
      content: string
      storyId: number
      chapterId?: number
    }): Promise<Comment | null> => {
      try {
        const res = await fetchWithMiddleware(`/api/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(comment),
        })

        const data = await res.json()

        // Invalidate related cache
        apiCache.invalidate(
          `comments_${comment.storyId}_${comment.chapterId || 'story'}`,
        )

        return data.data
      } catch (error) {
        console.error('Error creating comment:', error)
        return null
      }
    },

    /**
     * Update an existing comment
     */
    update: async (
      commentId: number,
      content: string,
    ): Promise<Comment | null> => {
      try {
        const res = await fetchWithMiddleware(`/api/comments/${commentId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content }),
        })

        const data = await res.json()

        // We'll need to invalidate all potential caches that could contain this comment
        // Since we don't know which story/chapter this belongs to from this context
        apiCache.clear()

        return data.data
      } catch (error) {
        console.error('Error updating comment:', error)
        return null
      }
    },

    /**
     * Delete a comment
     */
    delete: async (commentId: number): Promise<boolean> => {
      try {
        await fetchWithMiddleware(`/api/comments/${commentId}`, {
          method: 'DELETE',
        })

        // Similar to update, we need to invalidate potentially affected caches
        apiCache.clear()

        return true
      } catch (error) {
        console.error('Error deleting comment:', error)
        return false
      }
    },
  },

  banner: {
    /**
     * Get banners
     */
    getBanners: async (): Promise<Banner[]> => {
      try {
        const cacheKey = 'banners'

        // Check cache first
        const cachedBanners = apiCache.get<Banner[]>(cacheKey)
        if (cachedBanners) {
          return cachedBanners
        }

        const res = await fetchWithMiddleware(
          `${API_BASE_URL_V1}/books/topboxes?kind=1&limit=5`,
        )
        const data = await res.json()
        // raw data expected under data.data
        const items: any[] = Array.isArray(data.data) ? data.data : []
        const banners: Banner[] = items.map((item) => ({
          id: item.id,
          name: item.name,
          slug: item.url?.split('.com')[1] || new URL(item.url).pathname,
          banner_desktop: item.banner_desktop || item.bg_desktop,
          banner_mobile: item.banner_mobile,
          created_at: item.created_at,
          updated_at: item.updated_at,
          owner_name: item.owner_name,
        }))

        // Cache for 1 minute
        apiCache.set(cacheKey, banners, 1 * 60 * 1000)

        return banners
      } catch (error) {
        console.error('Error fetching banners:', error)
        return []
      }
    },
  },
}

/**
 * Get a story by its slug
 * @deprecated Use api.book.getBySlug instead
 */
export async function getStoryBySlug(slug: string): Promise<Story | null> {
  return api.book.getBySlug(slug)
}

/**
 * @deprecated Use api.book.getChapters instead
 */
export async function getStoryChapters(
  storyId: number | string,
): Promise<ChapterDetail[]> {
  return api.book.getChapters(storyId)
}

/**
 * Get a chapter by its ID
 * @deprecated Use api.chapter.getById instead
 */
export async function getChapterById(
  slug: string,
  chapterId: string | number,
): Promise<string> {
  return api.chapter.getById(slug, chapterId)
}

/**
 * Search stories by keyword
 * @deprecated Use api.search.stories instead
 */
export async function searchStories(
  keyword: string,
  page = 1,
): Promise<Story[]> {
  return api.search.meili(keyword, page)
}

/**
 * Get comments for a story or chapter
 * @deprecated Use api.comment.getAll instead
 */
export async function getComments(
  storyId: number,
  chapterId?: number,
): Promise<Comment[]> {
  return api.comment.getAll(storyId, chapterId)
}

/**
 * Create a new comment
 * @deprecated Use api.comment.create instead
 */
export async function createComment(comment: {
  content: string
  storyId: number
  chapterId?: number
}): Promise<Comment | null> {
  return api.comment.create(comment)
}

/**
 * Update a comment
 * @deprecated Use api.comment.update instead
 */
export async function updateComment(
  commentId: number,
  content: string,
): Promise<Comment | null> {
  return api.comment.update(commentId, content)
}

/**
 * Delete a comment
 * @deprecated Use api.comment.delete instead
 */
export async function deleteComment(commentId: number): Promise<boolean> {
  return api.comment.delete(commentId)
}

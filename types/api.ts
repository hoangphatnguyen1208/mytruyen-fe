export interface Poster {
  default: string
  '600': string
  '300': string
  '150': string
}

export interface Creator {
  id: number
  name: string
  avatar: string[]
  level: number
  exp: number
  object_type: string
}

export interface Author {
  id: number
  name: string
  avatar: string[]
  object_type?: string
}

export interface Genre {
  id: number
  name: string
  slug: string
  object_type: string
}

export interface BookStatus {
  id: number
  name: string
  slug: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Story {
  id: number | string
  name: string
  slug: string
  kind: number
  sex: number
  state?: string
  status_id: number
  link?: string
  note?: string
  status_name?: string
  first_chapter?: number
  latest_chapter?: number
  latest_index?: number
  high_quality?: number
  manager_pick?: number
  poster: Poster
  synopsis: string
  vote_count?: number
  review_score?: string
  average_rating?: string
  review_count?: number
  comment_count: number
  chapter_count: number
  view_count: number
  word_count: number
  new_chap_at: string
  created_at: string
  updated_at: string
  published_at?: string
  last_checked_at?: string | null
  published?: number
  user_id?: number
  object_type?: string
  bookmark_count?: number
  chapter_per_week: number
  ready_for_sale?: number
  discount_price?: number
  discount?: number
  creator: Creator
  author: Author
  genres: Genre[]
  status: BookStatus
}

export interface LatestStory {
  id: number
  name: string
  slug: string
  author: string | null
  genre: string | null
  chapter_count: number
  new_chap_at: string
}

export interface BookCheckUpdateResult {
  book_id: number
  status: 'updated' | 'up_to_date' | 'cooldown' | 'not_found_on_source'
  added_chapters: number
  chapter_count: number
  word_count: number
  status_name: string | null
  new_chap_at: string | null
  last_checked_at: string | null
  latest_chapter_index: number | null
  retry_after_seconds: number
}

export interface HotStory {
  book?: Story
  reading_count?: number
}

export interface ChapterDetail {
  id: number
  name: string
  index: number
  word_count: number
  published: boolean
  source_id?: number | null
  comment_count: number
  book_id: number
  view_count: number
  published_at: string
  created_at: string
  updated_at: string
}

export interface ChapterListPage {
  chapters: ChapterDetail[]
  page: number
  total: number
  totalPages: number
}

export interface ChapterSourceContent {
  chapter_id: number
  book_id: number
  index: number
  name: string
  source_id: number
  encrypted_content: string | null
  encryption: string
  is_locked: boolean
  unlock_price: number
  prev_index: number | null
  next_index: number | null
}

export interface Banner {
  id: number
  name: string
  slug: string
  banner_desktop: string
  banner_mobile: string
  created_at: string
  updated_at: string
  owner_name: string
}

export interface Pagination {
  page: number
  size: number
  total_items: number
  total_pages: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: Pagination
}

export interface Comment {
  id: number
  content: string
  userId: number
  storyId: number
  chapterId?: number
  createdAt: string
  updatedAt: string
  likes: number
  isLiked: boolean
  user: {
    id: number
    name: string
    avatar: string
  }
}

export interface SearchResultMetadata {
  book_id: string
  chapter_id: string
  chapter_index: number
}

export interface SearchResult {
  id: string
  score: number
  text: string
  metadata: SearchResultMetadata
}

export interface AiStoryMatch {
  name: string
  slug: string
  author: string | null
  poster: Record<string, string>
  chapter_count: number
  exact: boolean
}

export interface AiSearchResult {
  status: 'answered' | 'partial' | 'insufficient' | 'off_topic'
  claims: { text: string; sources: { title: string; url: string }[] }[]
  missing: string[]
  stories?: AiStoryMatch[]
}

export interface SearchResponse {
  status_code: number
  success: boolean
  message: string
  data: SearchResult[]
}

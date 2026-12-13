'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'

import { AiSummary } from '@/components/ai-summary'
import { StoryResults } from '@/components/story-results'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const MEANING_TAB = 'noi-dung'

export default function SearchPage() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  // const youtubeUrl = searchParams.get('youtube') || ''
  // const isAudioSearch = searchParams.get('audio') === '1'
  const router = useRouter()
  const tab = searchParams.get('tab') === MEANING_TAB ? MEANING_TAB : 'ten'
  // The model and the AI only run once the reader opens that tab, and their
  // results stay when switching back and forth.
  const [meaningQuery, setMeaningQuery] = useState('')
  useEffect(() => {
    if (tab === MEANING_TAB) setMeaningQuery(query)
  }, [tab, query])

  const openTab = (next: string) => {
    const params = new URLSearchParams({ q: query })
    if (next === MEANING_TAB) params.set('tab', MEANING_TAB)
    router.push(`/tim-kiem?${params}`, { scroll: false })
  }

  // Load audio search results from sessionStorage
  // useEffect(() => {
  //   if (isAudioSearch) {
  //     const savedResults = sessionStorage.getItem('audioSearchResults')
  //     const savedQuery = sessionStorage.getItem('audioSearchQuery')

  //     if (savedResults) {
  //       try {
  //         const parsedResults = JSON.parse(savedResults)
  //         setResults(parsedResults)
  //         setLoading(false)

  //         if (savedQuery) {
  //           setSearchQuery(savedQuery)
  //         }

  //         // Clear from sessionStorage
  //         sessionStorage.removeItem('audioSearchResults')
  //         sessionStorage.removeItem('audioSearchQuery')
  //       } catch (error) {
  //         console.error('Error parsing audio search results:', error)
  //         setLoading(false)
  //       }
  //     } else {
  //       setLoading(false)
  //     }
  //     return
  //   }
  // }, [isAudioSearch])

  // // Handle YouTube URL search
  // useEffect(() => {
  //   async function fetchYouTubeSearchResults() {
  //     if (!youtubeUrl || isAudioSearch) return

  //     setLoading(true)
  //     setSearchQuery(`Tìm kiếm bằng YouTube: "${youtubeUrl}"`)
  //     try {
  //       const content = await api.search.youtube(youtubeUrl)
  //       setResults(content)
  //     } catch (error) {
  //       console.error('Error fetching YouTube search results:', error)
  //       toast({
  //         title: 'Lỗi tìm kiếm',
  //         description: 'Không thể tìm kiếm bằng YouTube URL. Vui lòng thử lại.',
  //         variant: 'destructive',
  //       })
  //       setResults([])
  //     } finally {
  //       setLoading(false)
  //     }
  //   }

  //   fetchYouTubeSearchResults()
  // }, [youtubeUrl, isAudioSearch, toast])

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="mb-2 flex items-center gap-2 text-3xl font-bold">
          <Search className="h-8 w-8 text-primary" />
          Kết quả tìm kiếm
        </h1>
        {query && (
          <p className="font-semibold">Tìm kiếm: &quot;{query}&quot;</p>
        )}
      </div>

      {!query ? (
        <div className="py-12 text-center">
          <Search className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
          <p className="text-xl text-muted-foreground">
            Nhập từ khóa vào thanh tìm kiếm hoặc sử dụng tìm kiếm bằng giọng nói
          </p>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={openTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="ten">Tên truyện</TabsTrigger>
            <TabsTrigger value={MEANING_TAB}>Theo nội dung</TabsTrigger>
          </TabsList>
          <TabsContent
            value="ten"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <StoryResults
              key={query}
              query={query}
              by="title"
              onNoMatch={() => openTab(MEANING_TAB)}
            />
          </TabsContent>
          <TabsContent
            value={MEANING_TAB}
            forceMount
            className="data-[state=inactive]:hidden"
          >
            {meaningQuery === query && (
              <div key={query}>
                <AiSummary query={query} />
                <StoryResults query={query} by="meaning" />
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}

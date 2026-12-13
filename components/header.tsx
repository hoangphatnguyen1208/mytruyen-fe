'use client'

import type React from 'react'

import Link from '@/components/link'
import Image from 'next/image'
import { Search, Book, User, Tag, TrendingUp } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ThemeToggle } from '@/components/theme-toggle'
import { UserNav } from '@/components/user-nav'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useLanguage } from '@/contexts/language-context'
import { useState, useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useOnClickOutside } from '@/hooks/use-click-outside'
import { Story } from '@/types/api'
import { isYouTubeUrl } from '@/lib/api'
import { api } from '@/lib/api'

const LISTS = [
  { href: '/truyen', label: 'nav.all' },
  { href: '/de-cu', label: 'nav.recommended' },
  { href: '/truyen-hot', label: 'nav.hot' },
  { href: '/truyen-moi-len-chuong', label: 'nav.new' },
  { href: '/truyen-hoan-thanh', label: 'nav.complete' },
  { href: '/categories', label: 'nav.categories' },
]

export function Header() {
  const { t } = useLanguage()
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Story[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const searchRef = useRef<HTMLDivElement>(null)

  // Close suggestions when clicking outside
  useOnClickOutside(searchRef, () => setShowSuggestions(false))

  // Fetch suggestions when search query changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchQuery.length < 2) {
        setSuggestions([])
        return
      }

      // Don't show suggestions for YouTube URLs
      if (isYouTubeUrl(searchQuery)) {
        setSuggestions([])
        return
      }

      setIsLoading(true)
      try {
        const { data } = await api.search.books('title', searchQuery, 1, 5)
        setSuggestions(data)
        setShowSuggestions(true)
      } catch (error) {
        console.error('Error fetching suggestions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    const debounceTimer = setTimeout(() => {
      fetchSuggestions()
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // Check if it's a YouTube URL
      if (isYouTubeUrl(searchQuery.trim())) {
        router.push(`/tim-kiem?youtube=${encodeURIComponent(searchQuery.trim())}`)
      } else {
        router.push(`/tim-kiem?q=${encodeURIComponent(searchQuery.trim())}`)
      }
      setShowSuggestions(false)
    }
  }

  const handleSuggestionClick = (suggestion: Story) => {
    router.push(`/truyen/${suggestion.slug}`)

    setShowSuggestions(false)
  }

  // Get icon based on suggestion type
  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'story':
        return <Book className="mr-2 h-4 w-4 text-muted-foreground" />
      case 'author':
        return <User className="mr-2 h-4 w-4 text-muted-foreground" />
      case 'category':
        return <Tag className="mr-2 h-4 w-4 text-muted-foreground" />
      case 'popular':
        return <TrendingUp className="mr-2 h-4 w-4 text-muted-foreground" />
      default:
        return <Search className="mr-2 h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-background shadow-md">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 md:flex-nowrap md:py-3">
        {/* Logo section */}
        <div className="md:w-1/4">
          <Link href="/" className="flex items-center space-x-2 md:space-x-3">
            <Image
              src="/favicon.ico"
              alt="My Truyện Logo"
              width={40}
              height={40}
              className="h-8 w-8 md:h-10 md:w-10"
            />
            <div>
              <span className="text-xl font-bold text-primary md:text-2xl">
                My Truyện
              </span>
              <p className="hidden text-sm text-muted-foreground lg:block">
                {t('site.tagline')}
              </p>
            </div>
          </Link>
        </div>
        {/* Search section - centered */}
        <div className="order-last flex w-full justify-center md:order-none md:w-2/4">
          <div ref={searchRef} className="relative w-full md:max-w-md">
            <form onSubmit={handleSearch} className="flex">
              <div className="relative flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder={t('search.placeholder')}
                  className="w-full pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() =>
                    searchQuery.length >= 2 && setShowSuggestions(true)
                  }
                />
              </div>
              {/* <AudioSearchDialog /> is hidden while the backend has voice search turned off. */}
              <Button type="submit" className="ml-2">
                {t('search.button')}
              </Button>
            </form>

            {/* Search suggestions dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 mt-1 w-full rounded-md border bg-background shadow-lg">
                <div className="border-b p-2">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    {t('search.suggestions')}
                  </h3>
                </div>
                <ul>
                  {suggestions.map((suggestion, index) => (
                    <li key={index}>
                      <button
                        className="flex w-full items-center px-3 py-2 text-left hover:bg-muted"
                        onClick={() => handleSuggestionClick(suggestion)}
                      >
                        {/* {getSuggestionIcon(suggestion.type)} */}
                        <div>
                          <div className="font-medium">{suggestion.name}</div>
                          {suggestion.author && (
                            <div className="text-xs text-muted-foreground">
                              {suggestion.author?.name}
                            </div>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        {/* User controls section */}
        <div className="flex items-center justify-end gap-1 md:w-1/4 md:gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <UserNav />
        </div>
      </div>
      <nav
        aria-label="Danh sách truyện"
        className="container mx-auto flex gap-5 overflow-x-auto whitespace-nowrap px-4 pb-2 text-sm [scrollbar-width:none]"
      >
        {LISTS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            className="text-muted-foreground transition-colors hover:text-primary aria-[current=page]:font-medium aria-[current=page]:text-primary"
          >
            {t(label)}
          </Link>
        ))}
      </nav>
    </header>
  )
}

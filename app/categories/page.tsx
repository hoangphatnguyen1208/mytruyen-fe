import type { Metadata } from 'next'
import { ChevronRight } from 'lucide-react'

import Link from '@/components/link'
import { api } from '@/lib/api'

export const metadata: Metadata = { title: 'Thể loại truyện - My Truyện' }

export default async function CategoriesPage() {
  const genres = await api.genre.list()
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="mb-6 text-3xl font-bold">Thể loại truyện</h1>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {genres.map((genre) => (
          <Link
            key={genre.slug}
            href={`/category/${genre.slug}`}
            className="flex items-center justify-between rounded-lg border bg-card p-4 font-medium transition-colors hover:border-primary hover:text-primary"
          >
            {genre.name}
            <ChevronRight className="h-4 w-4" />
          </Link>
        ))}
      </div>
    </div>
  )
}

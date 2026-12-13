import { ChevronRight } from 'lucide-react'

import Link from '@/components/link'
import { StoryCardHorizontal } from '@/components/story-card-horizontal'
import { StoryCardVertical } from '@/components/story-card-vertical'
import { Button } from '@/components/ui/button'
import type { Story } from '@/types/api'

interface Props {
  stories: Story[]
  vertical: boolean
  href?: string
}

export function StoriesList({ stories, vertical, href }: Props) {
  if (vertical) {
    // 12 covers fill whole rows at 2, 3, 4 and 6 columns.
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {stories.slice(0, 12).map((story) => (
          <StoryCardVertical key={story.id} story={story} />
        ))}
      </div>
    )
  }
  return (
    <div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {stories.map((story, index) => (
          // One column on phones: six are enough before "Xem tất cả".
          <div key={story.id} className={index < 6 ? 'flex' : 'hidden lg:flex'}>
            <StoryCardHorizontal story={story} />
          </div>
        ))}
      </div>
      {href && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" asChild>
            <Link href={href}>
              Xem tất cả
              <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}

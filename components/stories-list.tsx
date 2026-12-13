import Link from '@/components/link'
import { Story } from '../types/api'
import { StoryCardVertical } from './story-card-vertical'
import { Button } from './ui/button'
import { ChevronRight } from 'lucide-react'
import { StoryCardHorizontal } from './story-card-horizontal'

interface Props {
  stories: Story[]
  vertical: boolean
  href?: string
}

export function StoriesList({ stories, vertical, href }: Props) {
  return vertical ? (
    <div className="w-full py-6">
      <div className="flex flex-wrap gap-4">
        {stories.slice(0, 12).map((story, index) => (
          <StoryCardVertical
            key={story.id || `story-v-${index}`}
            story={story}
          />
        ))}
      </div>
      {href && <SeeAll href={href} />}
    </div>
  ) : (
    <div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {stories.map((story: Story, index: number) => (
          <StoryCardHorizontal
            key={story.id || `story-${index}`}
            story={story}
          />
        ))}
      </div>
      {href && <SeeAll href={href} />}
    </div>
  )
}

function SeeAll({ href }: { href: string }) {
  return (
    <div className="mt-6 flex justify-center">
      <Button variant="outline" asChild>
        <Link href={href}>
          Xem tất cả
          <ChevronRight className="ml-1 h-4 w-4" />
        </Link>
      </Button>
    </div>
  )
}

import type { LucideIcon } from 'lucide-react'
import { ChevronRight } from 'lucide-react'

import Link from '@/components/link'

/** A titled block of the home page, with the link to its full list at the right. */
export function Section({
  title,
  icon: Icon,
  href,
  children,
}: {
  title: string
  icon: LucideIcon
  href?: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center text-xl font-semibold">
          <Icon className="mr-2 h-5 w-5 flex-none text-primary" />
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            className="flex flex-none items-center text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            Xem tất cả
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

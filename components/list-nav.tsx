'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import {
  CircleCheck,
  Clock,
  Flame,
  LayoutGrid,
  Star,
  Tags,
} from 'lucide-react'

import Link from '@/components/link'
import { useLanguage } from '@/contexts/language-context'

const LISTS = [
  { href: '/truyen', label: 'nav.all', icon: LayoutGrid },
  { href: '/de-cu', label: 'nav.recommended', icon: Star },
  { href: '/truyen-hot', label: 'nav.hot', icon: Flame },
  { href: '/truyen-moi-len-chuong', label: 'nav.new', icon: Clock },
  { href: '/truyen-hoan-thanh', label: 'nav.complete', icon: CircleCheck },
  { href: '/categories', label: 'nav.categories', icon: Tags },
]

/** Links to the story lists, as a row of tabs under the header. */
export function ListNav() {
  const { t } = useLanguage()
  const pathname = usePathname()
  const row = useRef<HTMLDivElement>(null)
  const current = pathname.startsWith('/category/') ? '/categories' : pathname

  // The row scrolls sideways on phones, so bring the current tab into it.
  useEffect(() => {
    const tab = row.current?.querySelector<HTMLElement>('[aria-current]')
    if (!row.current || !tab) return
    row.current.scrollLeft =
      tab.offsetLeft - (row.current.clientWidth - tab.clientWidth) / 2
  }, [current])

  return (
    <nav aria-label="Danh sách truyện" className="border-t">
      <div
        ref={row}
        className="container relative mx-auto flex overflow-x-auto px-1 [scrollbar-width:none] md:gap-2"
      >
        {LISTS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === href ? 'page' : undefined}
            className="group relative flex flex-none items-center gap-2 px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent hover:text-foreground aria-[current=page]:text-primary aria-[current=page]:after:bg-primary"
          >
            <Icon className="h-4 w-4 flex-none" />
            {t(label)}
          </Link>
        ))}
      </div>
    </nav>
  )
}

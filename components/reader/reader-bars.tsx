'use client'

import { forwardRef, type ReactNode } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, List } from 'lucide-react'

import Link from '@/components/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { ChapterLink } from './chapter-link'

/** Style for the icon-over-label buttons of the bottom bar on phones. */
export const barItemClass =
  'flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground active:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-5'

const barClass =
  'fixed inset-x-0 z-40 bg-background/90 backdrop-blur-md transition-transform duration-300 ease-out motion-reduce:transition-none'

interface StepProps {
  slug: string
  index: number | null
  onNavigate: (index: number) => void
}

export const ReaderProgressBar = forwardRef<HTMLDivElement>(
  function ReaderProgressBar(_, ref) {
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5"
      >
        <div
          ref={ref}
          className="h-full origin-left scale-x-0 bg-primary transition-transform duration-150 ease-out motion-reduce:transition-none"
        />
      </div>
    )
  },
)

export function ReaderTopBar({
  visible,
  onReveal,
  storyName,
  storyHref,
  title,
  onOpenToc,
  settings,
  ...step
}: {
  slug: string
  prevIndex: number | null
  nextIndex: number | null
  onNavigate: (index: number) => void
  visible: boolean
  /** Brings the bars back, e.g. when keyboard focus moves into them. */
  onReveal: () => void
  storyName: string
  storyHref: string
  title: string
  onOpenToc: () => void
  /** The settings popover with its trigger, for wide screens. */
  settings: ReactNode
}) {
  return (
    <header
      onFocusCapture={onReveal}
      className={cn(
        barClass,
        'top-0 border-b',
        visible ? 'translate-y-0' : '-translate-y-full',
      )}
    >
      {/* Same column as the text, so the bar's edges line up with it. The negative margins
          put the icons, not their padded hit areas, on the text's edges. */}
      <div className="reader-column mx-auto flex h-14 items-center gap-1 sm:gap-2">
        <Button variant="ghost" size="icon" className="-ml-3 shrink-0" asChild>
          <Link href={storyHref} aria-label="Về trang truyện">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1 leading-tight">
          <Link
            href={storyHref}
            className="block truncate text-xs text-muted-foreground hover:text-foreground"
          >
            {storyName}
          </Link>
          <p className="truncate text-sm font-medium">{title}</p>
        </div>
        <nav aria-label="Chuyển chương" className="-mr-3 hidden items-center gap-1 md:flex">
          <StepButton
            slug={step.slug}
            index={step.prevIndex}
            onNavigate={step.onNavigate}
            label="Chương trước (phím ←)"
          >
            <ChevronLeft />
          </StepButton>
          <Button variant="ghost" size="sm" onClick={onOpenToc}>
            <List />
            Mục lục
          </Button>
          <StepButton
            slug={step.slug}
            index={step.nextIndex}
            onNavigate={step.onNavigate}
            label="Chương tiếp (phím →)"
          >
            <ChevronRight />
          </StepButton>
          {settings}
        </nav>
      </div>
    </header>
  )
}

/** Thumb-reach controls for phones; wider screens use the top bar instead. */
export function ReaderBottomBar({
  visible,
  onReveal,
  onOpenToc,
  settings,
  slug,
  prevIndex,
  nextIndex,
  onNavigate,
}: {
  visible: boolean
  onReveal: () => void
  onOpenToc: () => void
  /** The settings popover with its trigger, styled with barItemClass. */
  settings: ReactNode
  slug: string
  prevIndex: number | null
  nextIndex: number | null
  onNavigate: (index: number) => void
}) {
  return (
    <nav
      aria-label="Điều khiển đọc"
      onFocusCapture={onReveal}
      className={cn(
        barClass,
        'bottom-0 border-t pb-[env(safe-area-inset-bottom)] md:hidden',
        visible ? 'translate-y-0' : 'translate-y-full',
      )}
    >
      <div className="grid h-14 grid-cols-4">
        <BarStep slug={slug} index={prevIndex} onNavigate={onNavigate} label="Trước">
          <ChevronLeft />
        </BarStep>
        <button type="button" className={barItemClass} onClick={onOpenToc}>
          <List />
          Mục lục
        </button>
        {settings}
        <BarStep slug={slug} index={nextIndex} onNavigate={onNavigate} label="Tiếp">
          <ChevronRight />
        </BarStep>
      </div>
    </nav>
  )
}

function StepButton({
  slug,
  index,
  onNavigate,
  label,
  children,
}: StepProps & { label: string; children: ReactNode }) {
  if (index === null) {
    return (
      <Button variant="ghost" size="icon" disabled aria-label={label}>
        {children}
      </Button>
    )
  }
  return (
    <Button variant="ghost" size="icon" asChild>
      <ChapterLink
        slug={slug}
        index={index}
        onNavigate={onNavigate}
        aria-label={label}
        title={label}
      >
        {children}
      </ChapterLink>
    </Button>
  )
}

function BarStep({
  slug,
  index,
  onNavigate,
  label,
  children,
}: StepProps & { label: string; children: ReactNode }) {
  if (index === null) {
    return (
      <button type="button" className={barItemClass} disabled>
        {children}
        {label}
      </button>
    )
  }
  return (
    <ChapterLink
      slug={slug}
      index={index}
      onNavigate={onNavigate}
      className={barItemClass}
    >
      {children}
      {label}
    </ChapterLink>
  )
}

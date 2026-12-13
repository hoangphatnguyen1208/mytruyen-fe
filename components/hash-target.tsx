'use client'

import { useEffect, useRef } from 'react'

/**
 * A link target. Next.js scrolls to the hash while the page is still its loading
 * placeholder, so a section that arrives later has to bring itself into view.
 */
export function HashTarget({
  id,
  className,
  children,
}: {
  id: string
  className?: string
  children: React.ReactNode
}) {
  const section = useRef<HTMLElement>(null)

  useEffect(() => {
    if (window.location.hash !== `#${id}`) return
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [id])

  return (
    <section id={id} ref={section} className={className}>
      {children}
    </section>
  )
}

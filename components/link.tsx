import NextLink from 'next/link'
import type { ComponentProps } from 'react'

/**
 * Link without automatic prefetching. A story page shows dozens of links, and prefetching
 * each one costs a server request even if the reader never opens it.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />
}

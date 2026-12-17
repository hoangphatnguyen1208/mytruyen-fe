import { Skeleton } from '@/components/ui/skeleton'

/** Shown while the server sends the chapter page; laid out like the reader to avoid a jump. */
export default function ChapterLoading() {
  return (
    <div className="min-h-screen" aria-busy="true">
      <div className="fixed inset-x-0 top-0 z-40 border-b bg-background/90">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <Skeleton className="h-8 w-8 rounded-md" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[42rem] px-5 pt-20 sm:px-8 sm:pt-24">
        <div className="mb-10 flex flex-col items-center gap-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-72 max-w-full" />
        </div>
        <div className="space-y-7">
          {[62, 48, 75, 54].map((lastLine, block) => (
            <div key={block} className="space-y-3">
              {[100, 100, 100, lastLine].map((width, line) => (
                <Skeleton
                  key={line}
                  className="h-4"
                  style={{ width: `${width}%` }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

'use client'

import { Share2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'

/** Opens the share sheet where there is one, and copies the link otherwise. */
export function ShareButton({ title }: { title: string }) {
  const { toast } = useToast()

  const share = async () => {
    const url = window.location.origin + window.location.pathname
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast({ title: 'Đã sao chép liên kết' })
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return
      toast({ title: 'Không chia sẻ được liên kết', variant: 'destructive' })
    }
  }

  return (
    <Button variant="outline" size="icon" aria-label="Chia sẻ" onClick={share}>
      <Share2 className="h-4 w-4" />
    </Button>
  )
}

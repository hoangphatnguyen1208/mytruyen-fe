"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Lock, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ReadingControls } from "./reading-controls"
import { getReadingPrefs } from "@/lib/reading-preferences"

type FontSize =
    | "small"
    | "medium"
    | "large"
    | "xlarge"
    | "xxlarge"
    | "xxxlarge"

interface Props {
    paragraphs?: string[]
    content?: string
    isLoading?: boolean
    error?: string | null
    isLocked?: boolean
    unlockPrice?: number
    onRetry?: () => void
    slug?: string
    chapterId?: string | number
}

const fontSizeClasses: Record<FontSize, string> = {
    small: "text-sm leading-relaxed",
    medium: "text-base leading-relaxed",
    large: "text-lg leading-relaxed",
    xlarge: "text-xl leading-relaxed",
    xxlarge: "text-2xl leading-relaxed",
    xxxlarge: "text-3xl leading-relaxed",
}

export function ReadingContent({
    paragraphs,
    content,
    isLoading = false,
    error = null,
    isLocked = false,
    unlockPrice = 0,
    onRetry,
}: Props) {
    const [fontSize, setFontSize] = useState<FontSize>("xlarge")

    useEffect(() => {
        const prefs = getReadingPrefs()
        setFontSize(prefs.fontSize)
    }, [])

    const handleFontSizeChange = useCallback((size: FontSize) => {
        setFontSize(size)
    }, [])

    const resolvedParagraphs =
        paragraphs ??
        (content
            ? content
                  .replace(/\r\n/g, "\n")
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean)
            : [])

    return (
        <div className="mb-6">
            <div className="mb-2 flex justify-end">
                <ReadingControls onFontSizeChange={handleFontSizeChange} />
            </div>

            <div className="rounded-lg border bg-card p-6 shadow-sm">
                <div className="max-w-none">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin" />
                            <p className="text-sm">Đang tải và giải mã nội dung chương...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                            <p className="text-sm text-destructive">{error}</p>
                            {onRetry && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={onRetry}
                                >
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Thử lại
                                </Button>
                            )}
                        </div>
                    ) : resolvedParagraphs.length > 0 ? (
                        <div className="space-y-4">
                            {resolvedParagraphs.map((paragraph, index) => (
                                <p
                                    key={index}
                                    className={fontSizeClasses[fontSize]}
                                >
                                    {paragraph}
                                </p>
                            ))}
                        </div>
                    ) : isLocked ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
                            <Lock className="h-6 w-6" />
                            <p className="text-sm">
                                Chương này hiện đang bị khóa trên nguồn gốc
                                {unlockPrice > 0
                                    ? ` (giá mở khóa: ${unlockPrice})`
                                    : ""}
                                .
                            </p>
                        </div>
                    ) : (
                        <p className="py-8 text-center text-muted-foreground">
                            Nội dung chương đang được cập nhật...
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

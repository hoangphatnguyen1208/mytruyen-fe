"use client"

// Key for storing the reading history in localStorage
const READING_HISTORY_KEY = "mytruyen_reading_history"

// Maximum history items to store
const MAX_HISTORY_ITEMS = 20

export interface ReadingHistoryItem {
    storyId: number
    storySlug: string
    storyName: string
    storyPoster?: string
    chapterId: number
    chapterName?: string
    /** How far into the chapter the reader got, from 0 to 1. */
    progress?: number
    readAt: string
}

/**
 * Get the reading history from localStorage
 */
export function getReadingHistory(): ReadingHistoryItem[] {
    if (typeof window === "undefined") {
        return []
    }

    try {
        const history = localStorage.getItem(READING_HISTORY_KEY)
        return history ? JSON.parse(history) : []
    } catch (error) {
        console.error("Error loading reading history:", error)
        return []
    }
}

/**
 * Add a story to the reading history
 */
export function addToReadingHistory(
    item: Omit<ReadingHistoryItem, "readAt">
): void {
    if (typeof window === "undefined") {
        return
    }

    try {
        const history = getReadingHistory()
        const previous = history.find(
            (historyItem) => historyItem.storyId === item.storyId
        )

        // Complete the item with the current timestamp, and keep the position reached
        // when the reader comes back to the same chapter.
        const newItem: ReadingHistoryItem = {
            ...item,
            progress:
                item.progress ??
                (previous?.chapterId === item.chapterId
                    ? previous.progress
                    : undefined),
            readAt: new Date().toISOString()
        }

        // Remove any existing entry for the same story
        const filteredHistory = history.filter(
            (historyItem) => historyItem.storyId !== item.storyId
        )

        // Add new item at the beginning
        const newHistory = [newItem, ...filteredHistory].slice(
            0,
            MAX_HISTORY_ITEMS
        )

        localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(newHistory))
    } catch (error) {
        console.error("Error saving reading history:", error)
    }
}

/**
 * Clear the reading history
 */
export function clearReadingHistory(): void {
    if (typeof window === "undefined") {
        return
    }

    try {
        localStorage.removeItem(READING_HISTORY_KEY)
    } catch (error) {
        console.error("Error clearing reading history:", error)
    }
}

/**
 * Remove a specific item from reading history
 */
export function removeFromReadingHistory(storyId: number): void {
    if (typeof window === "undefined") {
        return
    }

    try {
        const history = getReadingHistory()
        const filteredHistory = history.filter(
            (historyItem) => historyItem.storyId !== storyId
        )

        localStorage.setItem(
            READING_HISTORY_KEY,
            JSON.stringify(filteredHistory)
        )
    } catch (error) {
        console.error("Error removing item from reading history:", error)
    }
}

/**
 * How far the reader got into a chapter, if that chapter is the last one they opened in
 * the story. Returns null when nothing is saved.
 */
export function getReadingProgress(
    storyId: number | string,
    chapterId: number
): number | null {
    const item = getReadingHistory().find(
        (historyItem) => String(historyItem.storyId) === String(storyId)
    )
    if (!item || item.chapterId !== chapterId) {
        return null
    }
    return typeof item.progress === "number" && Number.isFinite(item.progress)
        ? Math.min(1, Math.max(0, item.progress))
        : null
}

/**
 * Saves the position reached in a chapter. Only updates the story's entry when it is for
 * that chapter, so a late save can't overwrite the chapter the reader moved on to.
 */
export function saveReadingProgress(
    storyId: number | string,
    chapterId: number,
    progress: number
): void {
    if (typeof window === "undefined") {
        return
    }

    try {
        const history = getReadingHistory()
        const item = history.find(
            (historyItem) => String(historyItem.storyId) === String(storyId)
        )
        if (!item || item.chapterId !== chapterId) {
            return
        }
        item.progress = Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 1000
        localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(history))
    } catch (error) {
        console.error("Error saving reading progress:", error)
    }
}

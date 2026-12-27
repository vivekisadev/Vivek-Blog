import type { BookData } from "@/app/actions/books"

export type ShelfStatus = "want-to-read" | "currently-reading" | "completed"

export interface SavedPassage {
  id: string
  bookId: string
  bookTitle: string
  chapter: string
  pageNumber: number
  spreadIndex: number
  text: string
  startOffset: number
  endOffset: number
  note: string
  color: string
  createdAt: string
}

export interface BookBookmark {
  id: string
  bookId: string
  bookTitle: string
  chapter: string
  pageNumber: number
  spreadIndex: number
  snippet: string
  createdAt: string
}

export interface CustomCollection {
  id: string
  name: string
  bookIds: string[]
}

export interface BookProgress {
  spreadIndex: number
  totalSpreads: number
  currentChapter?: string
  scrollTop?: number
  completedChapters: string[]
  lastReadAt: string
  knownUpdatedAt: string
}

export interface ReadingPreferences {
  fontSize: "sm" | "base" | "lg"
  lineHeight: "normal" | "relaxed" | "loose"
  paperTone: "cream" | "white" | "sepia"
  zoom?: number
}

export interface ReadingStats {
  activeSeconds: number
  pagesRead: number
  streakDays: number
  lastReadDate: string
  weeklyMinutes: Record<string, number> // YYYY-MM-DD -> minutes
}

export interface RecentChapterEntry {
  bookId: string
  bookTitle: string
  chapter: string
  spreadIndex: number
  viewedAt: string
}

export interface LibraryState {
  shelves: Record<string, ShelfStatus>
  favorites: string[]
  recentlyOpened: string[]
  customCollections: CustomCollection[]
  passages: SavedPassage[]
  bookmarks: BookBookmark[]
  progress: Record<string, BookProgress>
  stats: ReadingStats
  recentSearches: string[]
  recentChapters: RecentChapterEntry[]
  preferences: ReadingPreferences
  offlineBooks: Record<string, BookData>
}

const STORAGE_KEY = "vivek-library-state-v1"

export const DEFAULT_LIBRARY_STATE: LibraryState = {
  shelves: {},
  favorites: [],
  recentlyOpened: [],
  customCollections: [],
  passages: [],
  bookmarks: [],
  progress: {},
  stats: {
    activeSeconds: 0,
    pagesRead: 0,
    streakDays: 0,
    lastReadDate: "",
    weeklyMinutes: {},
  },
  recentSearches: [],
  recentChapters: [],
  preferences: {
    fontSize: "base",
    lineHeight: "relaxed",
    paperTone: "cream",
    zoom: 100,
  },
  offlineBooks: {},
}

export function loadLibraryState(): LibraryState {
  if (typeof window === "undefined") return DEFAULT_LIBRARY_STATE
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_LIBRARY_STATE
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_LIBRARY_STATE,
      ...parsed,
      stats: { ...DEFAULT_LIBRARY_STATE.stats, ...(parsed.stats || {}) },
      preferences: { ...DEFAULT_LIBRARY_STATE.preferences, ...(parsed.preferences || {}) },
    }
  } catch {
    return DEFAULT_LIBRARY_STATE
  }
}

export function saveLibraryState(state: LibraryState) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore quota errors
  }
}

export function getTodayKey(): string {
  return new Date().toISOString().split("T")[0]
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`
}

export function exportPassagesAsMarkdown(passages: SavedPassage[], title = "My Library Notes") {
  const lines: string[] = [`# ${title}`, "", `Exported on ${new Date().toLocaleDateString()}`, ""]
  const grouped = new Map<string, SavedPassage[]>()
  for (const p of passages) {
    const list = grouped.get(p.bookTitle) || []
    list.push(p)
    grouped.set(p.bookTitle, list)
  }

  for (const [bookTitle, items] of grouped.entries()) {
    lines.push(`## ${bookTitle}`, "")
    for (const item of items) {
      lines.push(`> "${item.text}"`)
      lines.push(`— *${item.chapter || "Chapter"} · Page ${item.pageNumber}*`)
      if (item.note) {
        lines.push("", `**Note:** ${item.note}`)
      }
      lines.push("")
    }
  }

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`
  a.click()
  URL.revokeObjectURL(url)
}

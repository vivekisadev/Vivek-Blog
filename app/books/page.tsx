"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Layout } from "@/components/layout"
import { Footer } from "@/components/footer"
import { Bookshelf, type BookshelfBook } from "@/components/motion/bookshelf"
import { Switch } from "@/components/motion/switch"
import { SoundProvider } from "@/lib/sound"
import { getBooks, type BookData, type BookPageData } from "@/app/actions/books"
import {
  LibraryReader,
  type PaginatedSpread,
  type RelatedArticle,
} from "@/components/library-reader"
import {
  exportPassagesAsMarkdown,
  formatDuration,
  getTodayKey,
  loadLibraryState,
  saveLibraryState,
  DEFAULT_LIBRARY_STATE,
  type LibraryState,
  type ShelfStatus,
} from "@/lib/library-store"
import {
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  Download,
  FolderPlus,
  Highlighter,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

const CLOTH_COLORS = [
  "#263849",
  "#8B2E24",
  "#2D4739",
  "#5A4A3A",
  "#383B53",
  "#733A27",
  "#1E3A3A",
  "#4A3D52",
]

const CHARS_PER_SIDE = 900

function splitTextIntoChunks(text: string, limit: number): string[] {
  if (!text?.trim()) return []
  if (text.length <= limit) return [text]
  const chunks: string[] = []
  const paragraphs = text.split("\n\n")
  let current = ""

  for (const para of paragraphs) {
    const candidate = current ? current + "\n\n" + para : para
    if (candidate.length <= limit) {
      current = candidate
    } else {
      if (current) chunks.push(current)
      if (para.length > limit) {
        const sentences = para.split(/(?<=\.\s)/)
        current = ""
        for (const sentence of sentences) {
          const next = current ? current + sentence : sentence
          if (next.length <= limit) {
            current = next
          } else {
            if (current) chunks.push(current)
            current = sentence
          }
        }
      } else {
        current = para
      }
    }
  }
  if (current) chunks.push(current)
  return chunks
}

function paginateBookSpreads(rawPages: BookPageData[]): PaginatedSpread[] {
  const sides: Array<{ text: string; chapterTitle: string; isFirst: boolean }> = []
  for (const raw of rawPages) {
    const merged = [raw.content, raw.backContent].filter((t) => t?.trim()).join("\n\n")
    const chunks = splitTextIntoChunks(merged, CHARS_PER_SIDE)
    chunks.forEach((chunk, i) => {
      sides.push({
        text: chunk,
        chapterTitle: raw.title || `Chapter ${raw.pageNumber}`,
        isFirst: i === 0,
      })
    })
  }

  const spreads: PaginatedSpread[] = []
  for (let i = 0; i < sides.length; i += 2) {
    const front = sides[i]
    const back = i + 1 < sides.length ? sides[i + 1] : undefined
    spreads.push({
      pageNumber: spreads.length + 1,
      chapterTitle: front.chapterTitle,
      frontText: front.text,
      frontIsFirst: front.isFirst,
      backText: back?.text,
      backChapterTitle: back?.chapterTitle,
      backIsFirst: back?.isFirst,
    })
  }
  return spreads
}

type ShelfFilter =
  | "all"
  | "currently-reading"
  | "want-to-read"
  | "completed"
  | "favorites"
  | "recent"
  | string

export default function BooksPage() {
  const [books, setBooks] = useState<BookData[]>([])
  const [relatedPosts, setRelatedPosts] = useState<RelatedArticle[]>([])
  const [loading, setLoading] = useState(true)

  const [libState, setLibState] = useState<LibraryState>(DEFAULT_LIBRARY_STATE)
  const [hydrated, setHydrated] = useState(false)

  const [previewBookId, setPreviewBookId] = useState<string | null>(null)
  const [readingBookId, setReadingBookId] = useState<string | null>(null)
  const [spreadIndex, setSpreadIndex] = useState(0)
  const [soundEnabled, setSoundEnabled] = useState(true)

  const [searchQuery, setSearchQuery] = useState("")
  const [shelfFilter, setShelfFilter] = useState<ShelfFilter>("all")
  const [activeBottomTab, setActiveBottomTab] = useState<"passages" | "stats">("passages")
  const [newCollectionName, setNewCollectionName] = useState("")
  const [showNewCollection, setShowNewCollection] = useState(false)
  const [editingPassageId, setEditingPassageId] = useState<string | null>(null)
  const [editingNoteText, setEditingNoteText] = useState("")

  const shelfContainerRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<HTMLDivElement>(null)

  const updateLib = useCallback((updater: (prev: LibraryState) => LibraryState) => {
    setLibState((prev) => {
      const next = updater(prev)
      saveLibraryState(next)
      return next
    })
  }, [])

  // Load books, offline fallback, URL ?book=&spread=, and related blog posts
  useEffect(() => {
    const initial = loadLibraryState()
    setLibState(initial)
    setHydrated(true)

    const params = new URLSearchParams(window.location.search)
    const urlBook = params.get("book")
    const urlSpread = Number(params.get("spread") || 0)

    getBooks()
      .then((data) => {
        const finalBooks = data.length > 0 ? data : Object.values(initial.offlineBooks)
        setBooks(finalBooks)
        setLoading(false)
        if (urlBook && finalBooks.some((b) => b.id === urlBook)) {
          setPreviewBookId(urlBook)
          setReadingBookId(urlBook)
          setSpreadIndex(isNaN(urlSpread) ? 0 : urlSpread)
        }
      })
      .catch(() => {
        const offlineList = Object.values(initial.offlineBooks)
        setBooks(offlineList)
        setLoading(false)
      })

    fetch("/api/books/related-posts")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.posts)) setRelatedPosts(d.posts)
      })
      .catch(() => {})
  }, [])

  // Auto-scroll reader into view when opened
  useEffect(() => {
    if (!readingBookId) return
    const timer = setTimeout(() => {
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 80)
    return () => clearTimeout(timer)
  }, [readingBookId])

  // Close book preview when clicking outside the shelf while in preview mode
  useEffect(() => {
    if (!previewBookId || readingBookId) return
    const handlePointerDown = (e: PointerEvent) => {
      if (shelfContainerRef.current && !shelfContainerRef.current.contains(e.target as Node)) {
        setPreviewBookId(null)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [previewBookId, readingBookId])

  // Filtered books for shelf
  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (shelfFilter === "currently-reading") return libState.shelves[b.id] === "currently-reading"
      if (shelfFilter === "want-to-read") return libState.shelves[b.id] === "want-to-read"
      if (shelfFilter === "completed") return libState.shelves[b.id] === "completed"
      if (shelfFilter === "favorites") return libState.favorites.includes(b.id)
      if (shelfFilter === "recent") return libState.recentlyOpened.includes(b.id)
      if (shelfFilter !== "all") {
        const col = libState.customCollections.find((c) => c.id === shelfFilter)
        if (col) return col.bookIds.includes(b.id)
      }
      return true
    })
  }, [books, shelfFilter, libState])

  // Advanced Search across title, author, and chapters
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (q.length < 2) return []
    const hits: Array<{
      bookId: string
      bookTitle: string
      author: string
      chapter: string
      spreadIndex: number
      snippet: string
    }> = []

    for (const book of books) {
      const spreads = paginateBookSpreads(book.pages)
      if (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)
      ) {
        hits.push({
          bookId: book.id,
          bookTitle: book.title,
          author: book.author,
          chapter: "Book Match",
          spreadIndex: libState.progress[book.id]?.spreadIndex || 0,
          snippet: `${book.title} by ${book.author || "Vivek Verma"}`,
        })
      }

      spreads.forEach((sp, idx) => {
        const combined = `${sp.frontText} ${sp.backText || ""}`
        const matchIdx = combined.toLowerCase().indexOf(q)
        if (matchIdx !== -1 && hits.length < 12) {
          const start = Math.max(0, matchIdx - 35)
          const end = Math.min(combined.length, matchIdx + q.length + 55)
          hits.push({
            bookId: book.id,
            bookTitle: book.title,
            author: book.author,
            chapter: sp.chapterTitle,
            spreadIndex: idx,
            snippet: `...${combined.slice(start, end)}...`,
          })
        }
      })
    }
    return hits
  }, [searchQuery, books, libState.progress])

  // Books with updates since last read
  const updatedBookAlerts = useMemo(() => {
    return books.filter((b) => {
      const prog = libState.progress[b.id]
      return prog && prog.knownUpdatedAt && b.updatedAt > prog.knownUpdatedAt
    })
  }, [books, libState.progress])

  const openBookAt = useCallback(
    (bookId: string, targetSpread?: number) => {
      const book = books.find((b) => b.id === bookId)
      if (!book) return
      const spreads = paginateBookSpreads(book.pages)
      const savedSpread = libState.progress[bookId]?.spreadIndex || 0
      const nextSpread = targetSpread !== undefined ? targetSpread : savedSpread
      const clampedSpread = Math.max(0, Math.min(Math.max(0, spreads.length - 1), nextSpread))

      setPreviewBookId(bookId)
      setReadingBookId(bookId)
      setSpreadIndex(clampedSpread)

      updateLib((prev) => {
        const existingProg = prev.progress[bookId]
        const currentChapter = spreads[clampedSpread]?.chapterTitle || "Chapter 1"
        const completedChapters = Array.from(
          new Set([...(existingProg?.completedChapters || []), currentChapter])
        )
        return {
          ...prev,
          shelves: {
            ...prev.shelves,
            [bookId]: prev.shelves[bookId] || "currently-reading",
          },
          recentlyOpened: [bookId, ...prev.recentlyOpened.filter((id) => id !== bookId)].slice(0, 8),
          recentChapters: [
            {
              bookId,
              bookTitle: book.title,
              chapter: currentChapter,
              spreadIndex: clampedSpread,
              viewedAt: new Date().toISOString(),
            },
            ...prev.recentChapters.filter(
              (rc) => !(rc.bookId === bookId && rc.chapter === currentChapter)
            ),
          ].slice(0, 6),
          progress: {
            ...prev.progress,
            [bookId]: {
              spreadIndex: clampedSpread,
              totalSpreads: spreads.length,
              currentChapter,
              scrollTop: existingProg?.scrollTop || 0,
              completedChapters,
              lastReadAt: new Date().toISOString(),
              knownUpdatedAt: book.updatedAt,
            },
          },
        }
      })
    },
    [books, libState.progress, updateLib]
  )

  const handleShelfChange = (nextId: string | null) => {
    if (nextId === null && previewBookId && !readingBookId) {
      openBookAt(previewBookId)
      return
    }
    if (nextId === null && readingBookId) {
      setReadingBookId(null)
      setPreviewBookId(null)
      return
    }
    setReadingBookId(null)
    setPreviewBookId(nextId)
  }

  const handleSpreadChange = useCallback(
    (newSpread: number) => {
      setSpreadIndex(newSpread)
      if (!readingBookId) return
      const book = books.find((b) => b.id === readingBookId)
      if (!book) return
      const spreads = paginateBookSpreads(book.pages)
      const currentChapter = spreads[newSpread]?.chapterTitle || ""

      updateLib((prev) => {
        const existing = prev.progress[readingBookId]
        const completed = Array.from(
          new Set([
            ...(existing?.completedChapters || []),
            ...(currentChapter ? [currentChapter] : []),
          ])
        )
        const isFinished = spreads.length > 0 && newSpread >= spreads.length - 1
        return {
          ...prev,
          shelves: isFinished
            ? { ...prev.shelves, [readingBookId]: "completed" }
            : prev.shelves,
          stats: {
            ...prev.stats,
            pagesRead: prev.stats.pagesRead + 1,
          },
          progress: {
            ...prev.progress,
            [readingBookId]: {
              spreadIndex: newSpread,
              totalSpreads: spreads.length,
              currentChapter,
              scrollTop: 0,
              completedChapters: completed,
              lastReadAt: new Date().toISOString(),
              knownUpdatedAt: book.updatedAt,
            },
          },
        }
      })
    },
    [readingBookId, books, updateLib]
  )

  const handleActiveSecondTick = useCallback(() => {
    const today = getTodayKey()
    updateLib((prev) => {
      const nextSeconds = prev.stats.activeSeconds + 1
      const prevDate = prev.stats.lastReadDate
      let nextStreak = prev.stats.streakDays || 1
      if (prevDate && prevDate !== today) {
        const diffDays = Math.round(
          (new Date(today).getTime() - new Date(prevDate).getTime()) / 86400000
        )
        nextStreak = diffDays === 1 ? nextStreak + 1 : 1
      }
      const prevDayMins = prev.stats.weeklyMinutes[today] || 0
      const updatedMins = nextSeconds % 60 === 0 ? prevDayMins + 1 : prevDayMins

      return {
        ...prev,
        stats: {
          ...prev.stats,
          activeSeconds: nextSeconds,
          streakDays: nextStreak,
          lastReadDate: today,
          weeklyMinutes: {
            ...prev.stats.weeklyMinutes,
            [today]: updatedMins,
          },
        },
      }
    })
  }, [updateLib])

  const shelfBooks: BookshelfBook[] = filteredBooks.map((book, index) => ({
    id: book.id,
    title: book.title,
    author: book.author || "Vivek Verma",
    color: CLOTH_COLORS[index % CLOTH_COLORS.length],
    thickness: Math.min(54, Math.max(34, 34 + book.pages.length * 2)),
  }))

  const readingBook = books.find((b) => b.id === readingBookId) ?? null
  const readingSpreads = useMemo(
    () => (readingBook ? paginateBookSpreads(readingBook.pages) : []),
    [readingBook]
  )

  const completedCount = Object.values(libState.shelves).filter((s) => s === "completed").length

  const continueReadingItems = useMemo(() => {
    return Object.entries(libState.progress)
      .map(([bookId, prog]) => {
        const book = books.find((b) => b.id === bookId)
        if (!book) return null
        const pct = prog.totalSpreads > 0
          ? Math.min(100, Math.round(((prog.spreadIndex + 1) / prog.totalSpreads) * 100))
          : 0
        return { book, prog, pct }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((a, b) => new Date(b.prog.lastReadAt).getTime() - new Date(a.prog.lastReadAt).getTime())
      .slice(0, 3)
  }, [libState.progress, books])

  return (
    <SoundProvider enabled={soundEnabled}>
      <Layout>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <main className="mt-4 sm:mt-6 mb-20 space-y-8">
            {/* Header */}
            <header className="text-center space-y-2">
              <h1 className="font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
                My Library<span className="text-[#DC3B26]">.</span>
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto text-sm">
                Click any spine to preview, click the cover again to read, and select any text to highlight or save notes.
              </p>
              <div className="pt-2 flex flex-wrap justify-center items-center gap-4">
                <Switch
                  checked={soundEnabled}
                  onCheckedChange={setSoundEnabled}
                  label="Shelf sounds"
                  sound={soundEnabled}
                />
              </div>
            </header>

            {/* Book Update Notification Banner */}
            {hydrated && continueReadingItems.length > 0 && !readingBookId && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                    Continue Reading · Pick Up Where You Left Off
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {continueReadingItems.map(({ book, prog, pct }) => (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => openBookAt(book.id, prog.spreadIndex)}
                      className="text-left p-4 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/75 dark:bg-zinc-900/60 hover:border-[#DC3B26] transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-editorial-mono text-zinc-500">
                        <span className="truncate">{prog.currentChapter || "Chapter 1"}</span>
                        <span className="text-[#DC3B26] font-medium shrink-0">{pct}%</span>
                      </div>
                      <p className="font-editorial text-lg font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {book.title}
                      </p>
                      <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-[#DC3B26] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-editorial-mono text-zinc-400">
                        <span>Page {prog.spreadIndex * 2 + 1}</span>
                        <span>
                          {new Date(prog.lastReadAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {updatedBookAlerts.length > 0 && (
              <div className="p-3 rounded-xl border border-amber-300/60 bg-amber-50/70 dark:bg-amber-950/20 dark:border-amber-800/50 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                  <Bell className="w-4 h-4 text-[#DC3B26] shrink-0" />
                  <span>
                    Updated content available in{" "}
                    <strong>{updatedBookAlerts.map((b) => b.title).join(", ")}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openBookAt(updatedBookAlerts[0].id)}
                  className="font-medium underline text-amber-900 dark:text-amber-200 shrink-0"
                >
                  Open
                </button>
              </div>
            )}

            {/* Advanced Search & Shelf Filter Bar */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && searchQuery.trim()) {
                        updateLib((prev) => ({
                          ...prev,
                          recentSearches: [
                            searchQuery.trim(),
                            ...prev.recentSearches.filter((s) => s !== searchQuery.trim()),
                          ].slice(0, 5),
                        }))
                      }
                    }}
                    placeholder="Search books by title, author, or inside chapters..."
                    className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/80 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewCollection((v) => !v)}
                  className="h-10 px-3.5 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/70 dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 inline-flex items-center justify-center gap-1.5 hover:border-zinc-400 transition-colors shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Collection</span>
                </button>
              </div>

              {showNewCollection && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    placeholder="Collection name (e.g. Systems, AI)..."
                    className="h-8 px-3 rounded-lg border border-[#E5E0D5] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs flex-1 max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCollectionName.trim()) return
                      const id = `col-${Date.now()}`
                      updateLib((prev) => ({
                        ...prev,
                        customCollections: [
                          ...prev.customCollections,
                          {
                            id,
                            name: newCollectionName.trim(),
                            bookIds: readingBookId ? [readingBookId] : [],
                          },
                        ],
                      }))
                      setNewCollectionName("")
                      setShowNewCollection(false)
                      toast.success("Collection created!")
                    }}
                    className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium"
                  >
                    Create
                  </button>
                </div>
              )}

              {/* Shelf Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: "all", label: `All (${books.length})` },
                  { id: "currently-reading", label: "Currently Reading" },
                  { id: "want-to-read", label: "Want to Read" },
                  { id: "completed", label: `Completed (${completedCount})` },
                  { id: "favorites", label: `Favorites (${libState.favorites.length})` },
                  { id: "recent", label: "Recently Opened" },
                  ...libState.customCollections.map((c) => ({ id: c.id, label: c.name })),
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setShelfFilter(tab.id)}
                    className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-colors ${
                      shelfFilter === tab.id
                        ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium"
                        : "bg-white/70 dark:bg-zinc-900 border border-[#E5E0D5] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Recent Searches */}
              {!searchQuery && libState.recentSearches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
                  <span>Recent:</span>
                  {libState.recentSearches.map((rs) => (
                    <button
                      key={rs}
                      type="button"
                      onClick={() => setSearchQuery(rs)}
                      className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
                    >
                      {rs}
                    </button>
                  ))}
                </div>
              )}

              {/* Search Results Dropdown */}
              {searchResults.length > 0 && (
                <div className="rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-[#E5E0D5] dark:divide-zinc-800 max-h-64 overflow-y-auto shadow-sm">
                  {searchResults.map((hit, idx) => (
                    <button
                      key={`${hit.bookId}-${hit.spreadIndex}-${idx}`}
                      type="button"
                      onClick={() => openBookAt(hit.bookId, hit.spreadIndex)}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F8F6F1] dark:hover:bg-zinc-800/60 transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        <span>{hit.bookTitle}</span>
                        <span className="font-editorial-mono text-[10px] text-[#DC3B26]">
                          {hit.chapter} · Jump &rarr;
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {hit.snippet}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 3D Interactive Bookshelf */}
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="animate-spin w-6 h-6 border-2 border-zinc-300 border-t-zinc-800 rounded-full" />
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border border-dashed border-[#E5E0D5] dark:border-zinc-800">
                <BookOpen className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No books in this shelf yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div ref={shelfContainerRef}>
                  <Bookshelf
                    books={shelfBooks}
                    value={previewBookId}
                    onValueChange={handleShelfChange}
                    sound={soundEnabled}
                    tilt={true}
                    height={230}
                  />
                  <div className="mx-auto max-w-2xl h-2.5 rounded-full bg-gradient-to-b from-[#DDD6C7] to-[#C9C0AE] dark:from-zinc-800 dark:to-zinc-900 shadow-sm" />
                </div>

                {readingBook ? (
                  <div ref={readerRef}>
                    <LibraryReader
                      key={readingBook.id}
                      book={readingBook}
                      allBooks={books}
                      relatedArticles={relatedPosts}
                      spreads={readingSpreads}
                      spreadIndex={spreadIndex}
                      onSpreadChange={handleSpreadChange}
                      shelfStatus={libState.shelves[readingBook.id]}
                      onShelfStatusChange={(status: ShelfStatus) =>
                        updateLib((prev) => ({
                          ...prev,
                          shelves: { ...prev.shelves, [readingBook.id]: status },
                        }))
                      }
                      isFavorite={libState.favorites.includes(readingBook.id)}
                      onToggleFavorite={() =>
                        updateLib((prev) => ({
                          ...prev,
                          favorites: prev.favorites.includes(readingBook.id)
                            ? prev.favorites.filter((id) => id !== readingBook.id)
                            : [...prev.favorites, readingBook.id],
                        }))
                      }
                      isOfflineSaved={Boolean(libState.offlineBooks[readingBook.id])}
                      onToggleOffline={() =>
                        updateLib((prev) => {
                          const nextOffline = { ...prev.offlineBooks }
                          if (nextOffline[readingBook.id]) {
                            delete nextOffline[readingBook.id]
                            toast.info("Removed from offline storage")
                          } else {
                            nextOffline[readingBook.id] = readingBook
                            toast.success("Saved for offline reading")
                          }
                          return { ...prev, offlineBooks: nextOffline }
                        })
                      }
                      passages={libState.passages}
                      onSavePassage={(p) =>
                        updateLib((prev) => ({
                          ...prev,
                          passages: [
                            {
                              ...p,
                              id: `pas-${Date.now()}`,
                              createdAt: new Date().toISOString(),
                            },
                            ...prev.passages,
                          ],
                        }))
                      }
                      onAddBookmark={(bm) =>
                        updateLib((prev) => ({
                          ...prev,
                          bookmarks: [
                            {
                              ...bm,
                              id: `bm-${Date.now()}`,
                              createdAt: new Date().toISOString(),
                            },
                            ...prev.bookmarks,
                          ],
                        }))
                      }
                      progress={libState.progress[readingBook.id]}
                      preferences={libState.preferences}
                      onUpdatePreferences={(preferences) =>
                        updateLib((prev) => ({ ...prev, preferences }))
                      }
                      onScrollPositionChange={(scrollTop) =>
                        updateLib((prev) => ({
                          ...prev,
                          progress: {
                            ...prev.progress,
                            [readingBook.id]: {
                              ...(prev.progress[readingBook.id] || {
                                spreadIndex,
                                totalSpreads: readingSpreads.length,
                                completedChapters: [],
                                lastReadAt: new Date().toISOString(),
                                knownUpdatedAt: readingBook.updatedAt,
                              }),
                              scrollTop,
                            },
                          },
                        }))
                      }
                      onActiveSecondTick={handleActiveSecondTick}
                      searchHighlight={searchQuery}
                      onSelectRelatedBook={(id) => openBookAt(id)}
                      onClose={() => {
                        setReadingBookId(null)
                        setPreviewBookId(null)
                      }}
                    />
                  </div>
                ) : previewBookId ? (
                  <p className="text-center font-editorial-mono text-xs text-zinc-500 dark:text-zinc-400">
                    Click the cover again to open and read, or click outside to put it back.
                  </p>
                ) : (
                  <p className="text-center font-editorial-mono text-xs text-zinc-500 dark:text-zinc-400">
                    Click any spine on the shelf above to preview a book.
                  </p>
                )}
              </div>
            )}

            {/* Saved Passages & Reading Statistics Dashboard */}
            {hydrated && (
              <section className="pt-8 border-t border-[#E5E0D5] dark:border-zinc-800 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveBottomTab("passages")}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeBottomTab === "passages"
                          ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                          : "border border-[#E5E0D5] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      <Highlighter className="w-3.5 h-3.5" />
                      <span>
                        Saved Passages &amp; Bookmarks ({libState.passages.length + libState.bookmarks.length})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveBottomTab("stats")}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeBottomTab === "stats"
                          ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                          : "border border-[#E5E0D5] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Reading Statistics</span>
                    </button>
                  </div>

                  {activeBottomTab === "passages" && libState.passages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => exportPassagesAsMarkdown(libState.passages)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E0D5] dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export All Notes (.md)</span>
                    </button>
                  )}
                </div>

                {activeBottomTab === "passages" ? (
                  <div className="space-y-4">
                    {libState.passages.length === 0 && libState.bookmarks.length === 0 ? (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4">
                        Select any text inside a book to highlight passages, save quotes, or attach personal notes.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {libState.passages.map((p) => (
                          <div
                            key={p.id}
                            className="p-4 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-editorial-mono text-zinc-500">
                              <button
                                type="button"
                                onClick={() => openBookAt(p.bookId, p.spreadIndex)}
                                className="text-[#DC3B26] hover:underline truncate text-left"
                              >
                                {p.bookTitle} · {p.chapter} · p.{p.pageNumber} &rarr;
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLib((prev) => ({
                                    ...prev,
                                    passages: prev.passages.filter((item) => item.id !== p.id),
                                  }))
                                }
                                aria-label="Delete passage"
                                className="text-zinc-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <blockquote
                              style={{ borderLeftColor: p.color }}
                              className="border-l-4 pl-3 text-xs sm:text-sm italic text-zinc-800 dark:text-zinc-200"
                            >
                              &ldquo;{p.text}&rdquo;
                            </blockquote>

                            {editingPassageId === p.id ? (
                              <div className="flex items-center gap-1.5 pt-1">
                                <input
                                  type="text"
                                  value={editingNoteText}
                                  onChange={(e) => setEditingNoteText(e.target.value)}
                                  className="flex-1 h-7 px-2 text-xs rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateLib((prev) => ({
                                      ...prev,
                                      passages: prev.passages.map((item) =>
                                        item.id === p.id
                                          ? { ...item, note: editingNoteText.trim() }
                                          : item
                                      ),
                                    }))
                                    setEditingPassageId(null)
                                  }}
                                  className="h-7 px-2.5 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                                <span>{p.note ? `Note: ${p.note}` : "No note"}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPassageId(p.id)
                                    setEditingNoteText(p.note || "")
                                  }}
                                  className="underline hover:text-zinc-800 dark:hover:text-zinc-200"
                                >
                                  {p.note ? "Edit note" : "Add note"}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}

                        {libState.bookmarks.map((bm) => (
                          <div
                            key={bm.id}
                            className="p-4 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-editorial-mono text-zinc-500">
                              <button
                                type="button"
                                onClick={() => openBookAt(bm.bookId, bm.spreadIndex)}
                                className="inline-flex items-center gap-1 text-[#DC3B26] hover:underline truncate"
                              >
                                <Bookmark className="w-3 h-3" />
                                {bm.bookTitle} · p.{bm.pageNumber} &rarr;
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLib((prev) => ({
                                    ...prev,
                                    bookmarks: prev.bookmarks.filter((item) => item.id !== bm.id),
                                  }))
                                }
                                className="text-zinc-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-zinc-400">{bm.snippet}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: "Books Completed", value: completedCount },
                      { label: "Pages Read", value: libState.stats.pagesRead },
                      { label: "Active Time", value: formatDuration(libState.stats.activeSeconds) },
                      { label: "Reading Streak", value: `${libState.stats.streakDays}d` },
                      { label: "Saved Passages", value: libState.passages.length },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="p-4 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 text-center"
                      >
                        <div className="font-editorial text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                          {stat.value}
                        </div>
                        <div className="font-editorial-mono text-[10px] uppercase tracking-wider text-zinc-500 mt-1">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </main>

          <Footer />
        </div>
      </Layout>
    </SoundProvider>
  )
}

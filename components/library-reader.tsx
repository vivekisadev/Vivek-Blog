"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Heart,
  Highlighter,
  Share2,
  SlidersHorizontal,
  StickyNote,
  WifiOff,
  X,
} from "lucide-react"
import { toast } from "sonner"
import type { BookData } from "@/app/actions/books"
import {
  exportPassagesAsMarkdown,
  type BookBookmark,
  type BookProgress,
  type ReadingPreferences,
  type SavedPassage,
  type ShelfStatus,
} from "@/lib/library-store"

export interface PaginatedSpread {
  pageNumber: number
  chapterTitle: string
  frontText: string
  frontIsFirst: boolean
  backText?: string
  backChapterTitle?: string
  backIsFirst?: boolean
}

export interface RelatedArticle {
  slug: string
  title: string
  tags: string[]
}

interface LibraryReaderProps {
  book: BookData
  allBooks: BookData[]
  relatedArticles: RelatedArticle[]
  spreads: PaginatedSpread[]
  spreadIndex: number
  onSpreadChange: (index: number) => void
  shelfStatus?: ShelfStatus
  onShelfStatusChange: (status: ShelfStatus) => void
  isFavorite: boolean
  onToggleFavorite: () => void
  isOfflineSaved: boolean
  onToggleOffline: () => void
  passages: SavedPassage[]
  onSavePassage: (passage: Omit<SavedPassage, "id" | "createdAt">) => void
  onAddBookmark: (bookmark: Omit<BookBookmark, "id" | "createdAt">) => void
  progress?: BookProgress
  preferences: ReadingPreferences
  onUpdatePreferences: (prefs: ReadingPreferences) => void
  onScrollPositionChange?: (scrollTop: number) => void
  onActiveSecondTick: () => void
  searchHighlight?: string
  onSelectRelatedBook: (bookId: string) => void
  onClose: () => void
}

const HIGHLIGHT_SWATCHES = ["#FEF08A", "#FECACA", "#BFDBFE", "#BBF7D0"]

export function LibraryReader({
  book,
  allBooks,
  relatedArticles,
  spreads,
  spreadIndex,
  onSpreadChange,
  shelfStatus,
  onShelfStatusChange,
  isFavorite,
  onToggleFavorite,
  isOfflineSaved,
  onToggleOffline,
  passages,
  onSavePassage,
  onAddBookmark,
  progress,
  preferences,
  onUpdatePreferences,
  onScrollPositionChange,
  onActiveSecondTick,
  searchHighlight,
  onSelectRelatedBook,
  onClose,
}: LibraryReaderProps) {
  const totalSpreads = Math.max(1, spreads.length)
  const current = spreads[spreadIndex] || spreads[0]
  const spreadContainerRef = useRef<HTMLDivElement>(null)

  const [showPrefs, setShowPrefs] = useState(false)
  const [selectionState, setSelectionState] = useState<{
    text: string
    pageNumber: number
    chapter: string
    rect: { top: number; left: number }
  } | null>(null)
  const [noteDraft, setNoteDraft] = useState("")
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [selectedColor, setSelectedColor] = useState(HIGHLIGHT_SWATCHES[0])

  // Restore saved scroll position when opening book
  useEffect(() => {
    if (progress?.scrollTop && spreadContainerRef.current) {
      spreadContainerRef.current.scrollTop = progress.scrollTop
    }
  }, [book.id])

  // Active reading timer — strictly ignores inactive/hidden browser tabs
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible" &&
        document.hasFocus()
      ) {
        onActiveSecondTick()
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [onActiveSecondTick])

  // Remaining reading time calculation (~200 wpm)
  const remainingMinutes = useMemo(() => {
    let wordsLeft = 0
    for (let i = spreadIndex; i < spreads.length; i++) {
      const s = spreads[i]
      wordsLeft += (s.frontText + " " + (s.backText || "")).trim().split(/\s+/).filter(Boolean).length
    }
    return Math.max(1, Math.ceil(wordsLeft / 200))
  }, [spreads, spreadIndex])

  // Chapters map for completion indicators & jump pills
  const chapters = useMemo(() => {
    const list: Array<{ title: string; firstSpread: number }> = []
    const seen = new Set<string>()
    spreads.forEach((s, idx) => {
      if (s.chapterTitle && !seen.has(s.chapterTitle)) {
        seen.add(s.chapterTitle)
        list.push({ title: s.chapterTitle, firstSpread: idx })
      }
    })
    return list
  }, [spreads])

  // Related books
  const relatedBooks = useMemo(() => {
    const words = book.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
    return allBooks
      .filter((b) => b.id !== book.id)
      .sort((a, b) => {
        const aScore = words.filter((w) => a.title.toLowerCase().includes(w)).length
        const bScore = words.filter((w) => b.title.toLowerCase().includes(w)).length
        return bScore - aScore
      })
      .slice(0, 3)
  }, [allBooks, book.id, book.title])

  const handleMouseUp = () => {
    const sel = window.getSelection()
    const text = sel?.toString().trim() || ""
    if (!text || text.length < 3 || !spreadContainerRef.current) {
      if (!showNoteInput) setSelectionState(null)
      return
    }

    const range = sel?.getRangeAt(0)
    if (!range || !spreadContainerRef.current.contains(range.commonAncestorContainer)) {
      return
    }

    const rect = range.getBoundingClientRect()
    const containerRect = spreadContainerRef.current.getBoundingClientRect()

    // Determine whether selection is on left or right page
    const isRightPage = rect.left - containerRect.left > containerRect.width / 2
    const pageNumber = isRightPage ? spreadIndex * 2 + 2 : spreadIndex * 2 + 1
    const chapter = isRightPage
      ? current?.backChapterTitle || current?.chapterTitle || "Chapter"
      : current?.chapterTitle || "Chapter"

    setSelectionState({
      text,
      pageNumber,
      chapter,
      rect: {
        top: Math.max(8, rect.top - containerRect.top - 48),
        left: Math.min(containerRect.width - 260, Math.max(8, rect.left - containerRect.left)),
      },
    })
  }

  const commitHighlight = (withNote: boolean) => {
    if (!selectionState) return
    onSavePassage({
      bookId: book.id,
      bookTitle: book.title,
      chapter: selectionState.chapter,
      pageNumber: selectionState.pageNumber,
      spreadIndex,
      text: selectionState.text,
      startOffset: 0,
      endOffset: selectionState.text.length,
      note: withNote ? noteDraft.trim() : "",
      color: selectedColor,
    })
    toast.success(withNote ? "Passage & note saved!" : "Passage highlighted & saved!")
    setSelectionState(null)
    setShowNoteInput(false)
    setNoteDraft("")
    window.getSelection()?.removeAllRanges()
  }

  const handleCopySelection = async () => {
    if (!selectionState) return
    await navigator.clipboard.writeText(selectionState.text)
    toast.success("Copied selected text")
    setSelectionState(null)
  }

  const handleBookmarkPage = () => {
    const snippet = (current?.frontText || "").slice(0, 90).trim()
    onAddBookmark({
      bookId: book.id,
      bookTitle: book.title,
      chapter: current?.chapterTitle || "Chapter",
      pageNumber: spreadIndex * 2 + 1,
      spreadIndex,
      snippet: snippet ? `${snippet}...` : book.title,
    })
    toast.success(`Bookmarked Page ${spreadIndex * 2 + 1}`)
  }

  const handleSharePageLink = async () => {
    const url = new URL(window.location.href)
    url.searchParams.set("book", book.id)
    url.searchParams.set("spread", String(spreadIndex))
    await navigator.clipboard.writeText(url.toString())
    toast.success("Page-specific link copied!")
  }

  const paperClasses =
    preferences.paperTone === "white"
      ? "bg-white dark:bg-zinc-900"
      : preferences.paperTone === "sepia"
        ? "bg-[#F4ECD8] dark:bg-zinc-900/90"
        : "bg-[#FCFBF8] dark:bg-zinc-900/70"

  const fontSizeClass =
    preferences.fontSize === "sm"
      ? "text-[13px]"
      : preferences.fontSize === "lg"
        ? "text-[16px]"
        : "text-[14px]"

  const lineHeightClass =
    preferences.lineHeight === "normal"
      ? "leading-normal"
      : preferences.lineHeight === "loose"
        ? "leading-loose"
        : "leading-relaxed"

  const bookPassages = passages.filter((p) => p.bookId === book.id)

  return (
    <section
      aria-label={`Reading ${book.title}`}
      className={`mt-4 rounded-2xl border border-[#E5E0D5] dark:border-zinc-800 ${paperClasses} shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300`}
    >
      {/* Top Reader Toolbar */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[#E5E0D5] dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-[#F8F6F1]/80 dark:bg-zinc-900">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-editorial-mono text-[10px] uppercase tracking-[0.14em] text-[#DC3B26]">
            <span>Now Reading</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-500 dark:text-zinc-400">~{remainingMinutes} min left</span>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-medium text-zinc-900 dark:text-zinc-100 truncate">
            {book.title}{" "}
            {book.author && (
              <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                — {book.author}
              </span>
            )}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Shelf Status Selector */}
          <select
            aria-label="Reading shelf status"
            value={shelfStatus || "currently-reading"}
            onChange={(e) => onShelfStatusChange(e.target.value as ShelfStatus)}
            className="h-8 px-2 rounded-lg border border-[#E5E0D5] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-200"
          >
            <option value="want-to-read">Want to Read</option>
            <option value="currently-reading">Currently Reading</option>
            <option value="completed">Completed</option>
          </select>

          <button
            type="button"
            onClick={onToggleFavorite}
            title="Favorite"
            className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border transition-colors ${
              isFavorite
                ? "border-[#DC3B26]/40 bg-[#DC3B26]/10 text-[#DC3B26]"
                : "border-[#E5E0D5] dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleBookmarkPage}
            title="Bookmark this page"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E5E0D5] dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSharePageLink}
            title="Copy page-specific link"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E5E0D5] dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleOffline}
            title={isOfflineSaved ? "Saved for offline reading" : "Save for offline reading"}
            className={`h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border text-xs transition-colors ${
              isOfflineSaved
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-[#E5E0D5] dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isOfflineSaved ? "Offline Ready" : "Save Offline"}</span>
          </button>

          {bookPassages.length > 0 && (
            <button
              type="button"
              onClick={() => exportPassagesAsMarkdown(bookPassages, `${book.title} Notes`)}
              title="Export notes as Markdown"
              className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#E5E0D5] dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">.md</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPrefs((v) => !v)}
              title="Reading preferences"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E5E0D5] dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {showPrefs && (
              <div className="absolute right-0 top-10 z-30 w-60 p-3.5 rounded-xl border border-[#E5E0D5] dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg space-y-3 text-xs">
                <div>
                  <span className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Font Size</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(["sm", "base", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onUpdatePreferences({ ...preferences, fontSize: sz })}
                        className={`py-1 rounded border ${
                          preferences.fontSize === sz
                            ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                            : "border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {sz.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Paper Tone</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(["cream", "white", "sepia"] as const).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => onUpdatePreferences({ ...preferences, paperTone: tone })}
                        className={`py-1 rounded border capitalize ${
                          preferences.paperTone === tone
                            ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                            : "border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Zoom ({preferences.zoom || 100}%)
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {([90, 100, 110, 125] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => onUpdatePreferences({ ...preferences, zoom: z })}
                        className={`py-1 rounded border ${
                          (preferences.zoom || 100) === z
                            ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                            : "border-zinc-200 dark:border-zinc-700"
                        }`}
                      >
                        {z}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 inline-flex items-center gap-1 px-3 rounded-lg border border-[#E5E0D5] dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Put back</span>
          </button>
        </div>
      </div>

      {/* Chapter Pills with Completion Indicators */}
      {chapters.length > 0 && (
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#E5E0D5] dark:border-zinc-800 flex items-center gap-2 overflow-x-auto no-scrollbar bg-[#F8F6F1]/40 dark:bg-zinc-950/30">
          <span className="font-editorial-mono text-[10px] uppercase tracking-wider text-zinc-400 shrink-0">
            Chapters:
          </span>
          {chapters.map((ch) => {
            const isCompleted = progress?.completedChapters.includes(ch.title)
            const isCurrent = current?.chapterTitle === ch.title
            return (
              <button
                key={ch.title}
                type="button"
                onClick={() => onSpreadChange(ch.firstSpread)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap transition-colors ${
                  isCurrent
                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium"
                    : "bg-white dark:bg-zinc-800 border border-[#E5E0D5] dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                }`}
              >
                {isCompleted && <Check className="w-3 h-3 text-emerald-500" />}
                <span>{ch.title}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Open Two-Page Spread with Text Selection Highlighter */}
      {spreads.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
          This book has no pages yet.
        </div>
      ) : (
        <div
          ref={spreadContainerRef}
          onMouseUp={handleMouseUp}
          onScroll={(e) => onScrollPositionChange?.((e.currentTarget as HTMLDivElement).scrollTop)}
          style={{ zoom: (preferences.zoom || 100) / 100 }}
          className="relative max-h-[560px] overflow-y-auto"
        >
          {/* Floating Selection Popover */}
          {selectionState && (
            <div
              style={{ top: selectionState.rect.top, left: selectionState.rect.left }}
              className="absolute z-40 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-2 space-y-2 animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="flex items-center gap-1.5">
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setSelectedColor(sw)}
                    style={{ backgroundColor: sw }}
                    className={`w-4 h-4 rounded-full border ${
                      selectedColor === sw ? "border-zinc-900 scale-110" : "border-zinc-300"
                    }`}
                    aria-label="Pick highlight color"
                  />
                ))}
                <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-0.5" />
                <button
                  type="button"
                  onClick={() => commitHighlight(false)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Highlighter className="w-3.5 h-3.5 text-[#DC3B26]" />
                  Highlight
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoteInput((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <StickyNote className="w-3.5 h-3.5" />
                  Note
                </button>
                <button
                  type="button"
                  onClick={handleCopySelection}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              {showNoteInput && (
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add a personal note..."
                    autoFocus
                    className="flex-1 h-7 px-2 text-xs rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
                  />
                  <button
                    type="button"
                    onClick={() => commitHighlight(true)}
                    className="h-7 px-2.5 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          )}

          <div
            className={`grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E5E0D5] dark:divide-zinc-800 ${fontSizeClass} ${lineHeightClass}`}
          >
            {/* Left Page */}
            <div className="p-6 sm:p-8 min-h-[300px] flex flex-col justify-between text-zinc-800 dark:text-zinc-200">
              <div>
                {current?.frontIsFirst && current.chapterTitle && (
                  <h3 className="font-editorial text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                    {current.chapterTitle}
                  </h3>
                )}
                {!current?.frontIsFirst && current?.chapterTitle && (
                  <p className="font-editorial-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                    {current.chapterTitle}
                  </p>
                )}
                <HighlightedText
                  text={current?.frontText || ""}
                  passages={bookPassages}
                  searchHighlight={searchHighlight}
                />
              </div>
              <div className="pt-4 font-editorial-mono text-[10px] text-zinc-400">
                p. {spreadIndex * 2 + 1}
              </div>
            </div>

            {/* Right Page */}
            <div className="p-6 sm:p-8 min-h-[300px] flex flex-col justify-between text-zinc-800 dark:text-zinc-200 bg-black/[0.015] dark:bg-white/[0.015]">
              <div>
                {current?.backText ? (
                  <>
                    {current.backIsFirst && current.backChapterTitle && (
                      <h3 className="font-editorial text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                        {current.backChapterTitle}
                      </h3>
                    )}
                    <HighlightedText
                      text={current.backText}
                      passages={bookPassages}
                      searchHighlight={searchHighlight}
                    />
                  </>
                ) : (
                  <p className="text-zinc-400 dark:text-zinc-600 italic text-xs">
                    End of chapter.
                  </p>
                )}
              </div>
              <div className="pt-4 font-editorial-mono text-[10px] text-zinc-400 text-right">
                p. {spreadIndex * 2 + 2}
              </div>
            </div>
          </div>

          {/* Pagination Controls */}
          <div className="px-5 sm:px-7 py-3.5 border-t border-[#E5E0D5] dark:border-zinc-800 flex items-center justify-between bg-[#F8F6F1]/70 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => onSpreadChange(Math.max(0, spreadIndex - 1))}
              disabled={spreadIndex === 0}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 disabled:opacity-35 hover:text-[#DC3B26] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="font-editorial-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Spread {spreadIndex + 1} of {totalSpreads} · Select text to highlight or save
            </span>

            <button
              type="button"
              onClick={() => onSpreadChange(Math.min(totalSpreads - 1, spreadIndex + 1))}
              disabled={spreadIndex >= totalSpreads - 1}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 disabled:opacity-35 hover:text-[#DC3B26] transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Related Books & Related Blog Articles */}
      {(relatedBooks.length > 0 || relatedArticles.length > 0) && (
        <div className="px-5 sm:px-7 py-4 border-t border-[#E5E0D5] dark:border-zinc-800 bg-[#F8F6F1]/50 dark:bg-zinc-950/40 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {relatedBooks.length > 0 && (
            <div>
              <p className="font-editorial-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                Related Books
              </p>
              <div className="flex flex-wrap gap-2">
                {relatedBooks.map((rb) => (
                  <button
                    key={rb.id}
                    type="button"
                    onClick={() => onSelectRelatedBook(rb.id)}
                    className="px-2.5 py-1 rounded-md border border-[#E5E0D5] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-[#DC3B26] text-zinc-700 dark:text-zinc-200 transition-colors"
                  >
                    {rb.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {relatedArticles.length > 0 && (
            <div>
              <p className="font-editorial-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                Related Blog Articles
              </p>
              <div className="flex flex-col gap-1">
                {relatedArticles.slice(0, 3).map((art) => (
                  <Link
                    key={art.slug}
                    href={`/posts/${art.slug}`}
                    className="text-zinc-700 dark:text-zinc-300 hover:text-[#DC3B26] truncate transition-colors"
                  >
                    &rarr; {art.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function HighlightedText({
  text,
  passages,
  searchHighlight,
}: {
  text: string
  passages: SavedPassage[]
  searchHighlight?: string
}) {
  if (!text) return null

  const renderWithMarks = (paragraph: string) => {
    const terms: Array<{ match: string; color: string }> = []
    if (searchHighlight && searchHighlight.trim().length >= 2) {
      terms.push({ match: searchHighlight.trim(), color: "#FDE047" })
    }
    for (const p of passages) {
      if (p.text.length >= 4 && paragraph.includes(p.text)) {
        terms.push({ match: p.text, color: p.color })
      }
    }

    if (terms.length === 0) return paragraph

    // Highlight first matching term cleanly
    const first = terms.find((t) => paragraph.toLowerCase().includes(t.match.toLowerCase()))
    if (!first) return paragraph

    const idx = paragraph.toLowerCase().indexOf(first.match.toLowerCase())
    if (idx === -1) return paragraph

    return (
      <>
        {paragraph.slice(0, idx)}
        <mark
          style={{ backgroundColor: first.color }}
          className="rounded-sm px-0.5 text-zinc-900"
        >
          {paragraph.slice(idx, idx + first.match.length)}
        </mark>
        {paragraph.slice(idx + first.match.length)}
      </>
    )
  }

  return (
    <div className="space-y-2.5 text-justify">
      {text.split("\n\n").map((para, i) => (
        <p key={i}>{renderWithMarks(para)}</p>
      ))}
    </div>
  )
}

"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import type { PostMeta } from "@/types/post"
import Link from "next/link"
import { ArrowUpRight, MessageSquare, Search, X } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { Footer } from "@/components/footer"
import { PaginationButtons } from "@/components/pagination-buttons"
import type { HomeContentProps } from "@/types/home"
import { CalendarHeatmapFloating } from "@/components/calendar-heatmap-floating"
import { useLike } from "@/hooks/use-like"
import { NewsletterSubscribe } from "@/components/newsletter-subscribe"
import { AUTHOR_NAME } from "@/lib/seo"
import { renderHighlightedTitle } from "@/lib/title-highlights"
import {
  SketchyFilterDefs,
  SketchyImage,
  getSlugFallbackIndex,
} from "@/components/sketchy-image"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ViewCounter } from "@/components/view-counter"

const PAGE_SIZE = 10

function formatEditorialDate(dateInput: string) {
  const date = new Date(dateInput)
  if (isNaN(date.getTime())) return dateInput
  return date
    .toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    })
    .toUpperCase()
}

function renderEditorialTitle(title: string) {
  return renderHighlightedTitle(title, undefined, true)
}

function useTags(initialTags: Array<{ tag: string; count: number }>) {
  const [allTags] = useState(initialTags)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)

  const handleTagClick = useCallback((tag: string | null) => {
    setSelectedTag(tag)
  }, [])

  return {
    allTags,
    selectedTag,
    handleTagClick,
  }
}

function usePosts(
  initialPosts: PostMeta[],
  allPosts: PostMeta[],
  selectedTag: string | null,
  searchQuery: string,
  initialCurrentPage: number,
  initialTotalPages: number
) {
  const [currentPage, setCurrentPage] = useState(initialCurrentPage)
  const [posts, setPosts] = useState(initialPosts)
  const [totalPages, setTotalPages] = useState(initialTotalPages)
  const [filteredCount, setFilteredCount] = useState(allPosts.length)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCurrentPage(1)
  }, [selectedTag, searchQuery])

  useEffect(() => {
    setLoading(true)
    setError(null)

    const normalizedQuery = searchQuery.trim().toLowerCase()
    const filteredPosts = allPosts.filter((post) => {
      const matchesTag = !selectedTag || post.tags.includes(selectedTag)
      const matchesSearch =
        !normalizedQuery ||
        post.title.toLowerCase().includes(normalizedQuery) ||
        (post.excerpt && post.excerpt.toLowerCase().includes(normalizedQuery)) ||
        post.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
      return matchesTag && matchesSearch
    })

    setFilteredCount(filteredPosts.length)
    const newTotalPages = Math.ceil(filteredPosts.length / PAGE_SIZE)
    setTotalPages(newTotalPages)

    const startIndex = (currentPage - 1) * PAGE_SIZE
    const endIndex = startIndex + PAGE_SIZE
    setPosts(filteredPosts.slice(startIndex, endIndex))
    setLoading(false)
  }, [currentPage, selectedTag, searchQuery, allPosts])

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  return {
    currentPage,
    posts,
    totalPages,
    filteredCount,
    loading,
    error,
    handlePageChange,
  }
}

export function HomeContent({ initialData }: HomeContentProps) {
  const { allTags, selectedTag, handleTagClick } = useTags(initialData.tags)
  const [searchQuery, setSearchQuery] = useState("")
  const [showSearch, setShowSearch] = useState(false)

  const featuredPost = initialData.allPosts[0]
  const remainingAllPosts = useMemo(() => {
    if (!selectedTag && !searchQuery.trim() && initialData.allPosts.length > 1) {
      return initialData.allPosts.slice(1)
    }
    return initialData.allPosts
  }, [initialData.allPosts, selectedTag, searchQuery])

  const { currentPage, posts, totalPages, filteredCount, loading, error, handlePageChange } = usePosts(
    remainingAllPosts.slice(0, PAGE_SIZE),
    remainingAllPosts,
    selectedTag,
    searchQuery,
    initialData.currentPage,
    Math.ceil(remainingAllPosts.length / PAGE_SIZE)
  )

  function LikeCountDisplay({ id, initialLikes }: { id: string; initialLikes?: number }) {
    const { likeCount } = useLike(id, initialLikes)
    return (
      <span className="inline-flex items-center gap-1">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          stroke="currentColor"
          className="w-3.5 h-3.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.835 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
          />
        </svg>
        {likeCount}
      </span>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <SketchyFilterDefs />

      {/* Screen-reader / SEO H1 */}
      <h1 className="sr-only">
        {AUTHOR_NAME} — Personal Blog, Technical Writing &amp; Engineering Notes
      </h1>

      {/* Featured Essay Hero */}
      {featuredPost && !selectedTag && !searchQuery.trim() && (
        <section className="pb-12 border-b border-[#E5E0D5] dark:border-zinc-800">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 font-editorial-mono text-[11px] uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">
                <span className="text-[#DC3B26] text-xs" aria-hidden="true">
                  ✦
                </span>
                <span>Featured Essay</span>
              </div>

              <Link href={`/posts/${featuredPost.slug}`} className="group block">
                <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[3.25rem] font-medium leading-[1.08] tracking-tight text-zinc-900 dark:text-zinc-100 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors">
                  {renderHighlightedTitle(featuredPost.title, featuredPost.titleHighlights, true)}
                </h2>
              </Link>

              {featuredPost.excerpt && (
                <p className="text-[15px] sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md line-clamp-3">
                  {featuredPost.excerpt}
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link
                  href={`/posts/${featuredPost.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 border-b border-zinc-900 dark:border-zinc-100 pb-0.5 hover:text-[#DC3B26] hover:border-[#DC3B26] dark:hover:text-[#E85D48] dark:hover:border-[#E85D48] transition-colors"
                >
                  <span>Read essay</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>

                <div className="font-editorial-mono text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                  <span>{featuredPost.readingTime || 1} min read</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      Posted by{" "}
                      <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                        {AUTHOR_NAME}
                      </span>
                    </span>
                    <img
                      src="/viveklogo.jpg"
                      alt={AUTHOR_NAME}
                      className="w-5 h-5 rounded-full object-cover ring-1 ring-[#E5E0D5] dark:ring-zinc-700 shrink-0"
                    />
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Link href={`/posts/${featuredPost.slug}`} className="group block">
                <SketchyImage
                  src={featuredPost.coverImage}
                  tags={[...(featuredPost.rawTags || []), ...(featuredPost.tags || [])]}
                  fallbackText={`${featuredPost.title} ${featuredPost.excerpt || ""}`}
                  decorative={true}
                  variant="hero"
                  className="w-full"
                />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Latest Writing Header & Filters */}
      <section className="mt-8 sm:mt-10">
        <div className="flex flex-row items-baseline justify-between gap-2 pb-3 sm:pb-4 border-b border-[#E5E0D5] dark:border-zinc-800">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
              Latest writing
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            {showSearch ? (
              <div className="relative w-56 sm:w-64">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter articles..."
                  aria-label="Filter articles"
                  autoFocus
                  className="w-full h-8 pl-8 pr-7 text-xs rounded-md border border-[#DED9CD] dark:border-zinc-700 bg-white/70 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    setShowSearch(false)
                  }}
                  aria-label="Close search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Filter</span>
              </button>
            )}

            {allTags.length > 0 && (
              <div className="w-[150px]">
                <Select
                  value={selectedTag || "all"}
                  onValueChange={(value) => handleTagClick(value === "all" ? null : value)}
                >
                  <SelectTrigger className="h-8 border-0 bg-transparent shadow-none text-xs font-medium text-zinc-700 dark:text-zinc-300 px-2 focus:ring-0">
                    <SelectValue placeholder="All topics" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All topics ({initialData.allPosts.length})</SelectItem>
                    {allTags.map(({ tag, count }) => (
                      <SelectItem key={tag} value={tag}>
                        {tag} ({count})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        {/* Post List */}
        <div className="divide-y divide-[#E5E0D5] dark:divide-zinc-800/80">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="py-7 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                <Skeleton className="w-full sm:w-48 h-28 rounded-sm" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-3 w-48" />
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))
          ) : error ? (
            <p className="py-8 text-red-500 dark:text-red-400 text-sm">{error}</p>
          ) : posts.length > 0 ? (
            posts.map((post, index) => {
              const primaryTag = post.tags?.[0] || "Writing"
              return (
                <article key={post.slug} className="group py-5 sm:py-7">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="flex flex-row items-center gap-3.5 sm:gap-7"
                  >
                    {/* Sketchy Thumbnail (2:1 ratio, 112px mobile / 256px desktop) */}
                    <SketchyImage
                      src={post.coverImage}
                      tags={[...(post.rawTags || []), ...(post.tags || [])]}
                      fallbackText={`${post.title} ${post.excerpt || ""}`}
                      decorative={true}
                      variant="thumbnail"
                      className="w-28 sm:w-64 shrink-0"
                    />

                    {/* Editorial Meta + Title */}
                    <div className="flex-1 min-w-0">
                      <div className="font-editorial-mono text-[10px] sm:text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 mb-1 sm:mb-2">
                        <time dateTime={new Date(post.date).toISOString()}>
                          {formatEditorialDate(post.date)}
                        </time>
                        <span className="text-zinc-300 dark:text-zinc-600">/</span>
                        <span className="text-zinc-700 dark:text-zinc-300">{primaryTag}</span>
                        <span className="text-zinc-300 dark:text-zinc-600">/</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span>
                            Posted by{" "}
                            <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                              {AUTHOR_NAME}
                            </span>
                          </span>
                          <img
                            src="/viveklogo.jpg"
                            alt={AUTHOR_NAME}
                            className="w-4 h-4 rounded-full object-cover ring-1 ring-[#E5E0D5] dark:ring-zinc-700 shrink-0"
                          />
                        </span>
                      </div>

                      <h3 className="font-editorial text-lg sm:text-2xl font-medium leading-snug tracking-tight text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] dark:group-hover:text-[#E85D48] transition-colors break-words whitespace-normal">
                        {renderHighlightedTitle(post.title, post.titleHighlights, false)}
                      </h3>

                      <div className="mt-1.5 hidden sm:flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 font-editorial-mono">
                        <span>{post.readingTime || 1} min read</span>
                        <span>·</span>
                        <ViewCounter
                          slug={post.slug}
                          initialViews={initialData.stats?.[post.slug]?.views || 0}
                        />
                        <span>·</span>
                        <LikeCountDisplay
                          id={post.slug}
                          initialLikes={initialData.stats?.[post.slug]?.likes || 0}
                        />
                      </div>
                    </div>

                    {/* Arrow */}
                    <div className="flex items-center justify-center text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0">
                      <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                  </Link>
                </article>
              )
            })
          ) : (
            <div className="py-12 text-center">
              <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                No matching essays found ({filteredCount}).
              </p>
              {(selectedTag || searchQuery) && (
                <button
                  onClick={() => {
                    handleTagClick(null)
                    setSearchQuery("")
                  }}
                  className="mt-3 text-xs font-medium text-[#DC3B26] hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </div>

        {!loading && !error && totalPages > 1 && (
          <div className="mt-8">
            <PaginationButtons
              key={currentPage + "-" + totalPages}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              className="animate-in fade-in duration-300"
            />
          </div>
        )}
      </section>

      {/* Activity Heatmap, Guestbook & Newsletter */}
      <section className="mt-14 pt-10 border-t border-[#E5E0D5] dark:border-zinc-800 space-y-8">
        <CalendarHeatmapFloating posts={initialData.allPosts} notes={initialData.notes || []} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/guestbook"
            className="group flex flex-col justify-between p-6 rounded-2xl bg-white/60 dark:bg-zinc-900/50 border border-[#E5E0D5] dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all duration-300"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-[#F8F6F1] dark:bg-zinc-800 border border-[#E5E0D5] dark:border-zinc-700">
                  <MessageSquare className="w-5 h-5 text-[#DC3B26]" />
                </div>
                <h3 className="font-editorial text-xl font-medium text-zinc-900 dark:text-zinc-100">
                  Sign my Guestbook
                </h3>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4">
                Drop a message, say hi, or share your thoughts with other visitors.
              </p>
            </div>
            <div className="flex items-center text-xs font-editorial-mono uppercase tracking-wider text-zinc-800 dark:text-zinc-200 group-hover:text-[#DC3B26] transition-colors">
              Leave a message <ArrowUpRight className="w-3.5 h-3.5 ml-1.5" />
            </div>
          </Link>

          <NewsletterSubscribe />
        </div>
      </section>

      <Footer />
    </div>
  )
}

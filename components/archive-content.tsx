"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import type { PostsByYear } from "@/types/post"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { getPostsByYearAction } from "@/app/actions/posts"
import { delay } from "@/app/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Footer } from "@/components/footer"
import type { ArchiveContentProps } from "@/types/archive"
import { format } from "date-fns"
import { ArchiveHeroIllustration } from "@/components/editorial-illustrations"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

function useTags(initialTags: Array<{ tag: string; count: number }>) {
  const [allTags] = useState(initialTags)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const handleTagClick = useCallback(async (tag: string | null) => {
    setIsTransitioning(true)
    setSelectedTag(tag)
    await delay(200)
    setIsTransitioning(false)
  }, [])

  return {
    allTags,
    selectedTag,
    isTransitioning,
    handleTagClick,
  }
}

function usePosts(initialPosts: PostsByYear, selectedTag: string | null) {
  const [postsByYear, setPostsByYear] = useState(initialPosts)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (selectedTag === null) {
      setPostsByYear(initialPosts)
      return
    }

    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const posts = await getPostsByYearAction(selectedTag)
        setPostsByYear(posts)
      } catch (error) {
        console.error("Error fetching data:", error)
        setError("Failed to load articles. Please try again later.")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [selectedTag, initialPosts])

  return {
    postsByYear,
    loading,
    error,
  }
}

export function ArchiveContent({ initialData }: ArchiveContentProps) {
  const { allTags, selectedTag, isTransitioning, handleTagClick } = useTags(initialData.tags)
  const { postsByYear, loading, error } = usePosts(initialData.postsByYear, selectedTag)

  const tagSelector = useMemo(
    () => (
      <div className="w-[140px]">
        <Select
          value={selectedTag || "all"}
          onValueChange={(value) => handleTagClick(value === "all" ? null : value)}
        >
          <SelectTrigger className="h-8 border-0 bg-transparent shadow-none text-xs font-medium text-zinc-700 dark:text-zinc-300 px-2 focus:ring-0">
            <SelectValue placeholder="All tags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tags</SelectItem>
            {allTags
              .filter(({ tag }) => tag && tag.trim() !== "")
              .map(({ tag }) => (
                <SelectItem key={tag} value={tag}>
                  {tag}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
    ),
    [allTags, selectedTag, handleTagClick]
  )

  const sortedYears = Object.entries(postsByYear).sort((a, b) => Number(b[0]) - Number(a[0]))

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Editorial Hero */}
      <header className="pb-8 mb-8 border-b border-[#E5E0D5] dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6 space-y-2">
          <h1 className="font-editorial text-5xl sm:text-6xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
            Archive<span className="text-[#DC3B26]">.</span>
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            All my writing, by year.
          </p>
        </div>
        <div className="md:col-span-6">
          <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#EFECE4] p-2">
            <ArchiveHeroIllustration />
          </div>
        </div>
      </header>

      <main className={`transition-opacity duration-200 ${isTransitioning ? "opacity-50" : "opacity-100"}`}>
        {loading && sortedYears.length === 0 ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="space-y-4">
                <Skeleton className="h-8 w-24" />
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((__, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>
        ) : sortedYears.length > 0 ? (
          <div className="space-y-12">
            {sortedYears.map(([year, posts], yearIdx) => (
              <section key={year}>
                <div className="flex items-baseline justify-between pb-3 border-b border-[#E5E0D5] dark:border-zinc-800">
                  <h2 className="font-editorial text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {year}
                  </h2>
                  {yearIdx === 0 && allTags.length > 0 && tagSelector}
                </div>

                <div className="divide-y divide-[#E5E0D5] dark:divide-zinc-800/80">
                  {posts.map((post) => {
                    const formattedDate = format(new Date(post.date), "MMM dd").toUpperCase()
                    const readTime = `${post.readingTime || 1} min read`
                    return (
                      <Link
                        key={post.id}
                        href={`/posts/${post.id}`}
                        className="group py-4 sm:py-4.5 flex items-center justify-between gap-4 hover:bg-black/[0.015] dark:hover:bg-white/[0.02] -mx-2 px-2 rounded transition-colors"
                      >
                        {/* Mobile Layout */}
                        <div className="sm:hidden flex-1 min-w-0">
                          <div className="font-editorial-mono text-[11px] uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400 mb-1">
                            {formattedDate} <span className="mx-1 text-zinc-300 dark:text-zinc-600">/</span> {readTime}
                          </div>
                          <div className="font-editorial text-lg font-medium leading-snug text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] transition-colors">
                            {post.title}
                          </div>
                          <span className="sr-only"> — Posted by Vivek Verma</span>
                        </div>

                        {/* Desktop Layout */}
                        <div className="hidden sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 flex-1 min-w-0">
                          <time
                            dateTime={new Date(post.date).toISOString()}
                            className="col-span-2 font-editorial-mono text-xs uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400"
                          >
                            {formattedDate}
                          </time>
                          <div className="col-span-8 font-editorial text-xl font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] transition-colors truncate pr-4">
                            {post.title}
                            <span className="sr-only"> — Posted by Vivek Verma</span>
                          </div>
                          <div className="col-span-2 text-right font-editorial-mono text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                            {readTime}
                          </div>
                        </div>

                        <ArrowUpRight className="w-4 h-4 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </Link>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 dark:text-zinc-400 text-sm py-8">
            No posts found for this tag.
          </p>
        )}
      </main>

      <Footer />
    </div>
  )
}

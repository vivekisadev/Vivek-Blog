"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"
import {
  SketchyFilterDefs,
  SketchyImage,
  getSlugFallbackIndex,
} from "@/components/sketchy-image"
import { renderHighlightedTitle, type TitleHighlight } from "@/lib/title-highlights"

interface NavPost {
  slug: string
  title: string
  titleHighlights?: TitleHighlight[]
  coverImage?: string
  readingTime?: number
  tags?: string[]
  rawTags?: string[]
}

interface PostNavigationProps {
  newerPost?: NavPost | null
  olderPost?: NavPost | null
  relatedPosts?: NavPost[]
}

export function PostNavigation({
  newerPost,
  olderPost,
  relatedPosts = [],
}: PostNavigationProps) {
  const router = useRouter()

  // Power-user keyboard navigation: J / ArrowRight = Older, K / ArrowLeft = Newer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if ((e.key === "k" || e.key === "ArrowLeft") && newerPost) {
        router.push(`/posts/${newerPost.slug}`)
      } else if ((e.key === "j" || e.key === "ArrowRight") && olderPost) {
        router.push(`/posts/${olderPost.slug}`)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [newerPost, olderPost, router])

  return (
    <div className="mt-14 pt-8 border-t border-[#E5E0D5] dark:border-zinc-800 space-y-8">
      <SketchyFilterDefs />

      {/* Newer / Older Post Navigation */}
      {(newerPost || olderPost) && (
        <nav aria-label="Post navigation" className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-editorial-mono uppercase tracking-[0.12em] text-zinc-400">
            <span>Continue Reading</span>
            <span className="hidden sm:inline">Shortcut: ← / → or K / J</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {newerPost ? (
              <Link
                href={`/posts/${newerPost.slug}`}
                className="group p-3.5 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors flex items-center gap-3.5"
              >
                <SketchyImage
                  src={newerPost.coverImage}
                  tags={[...(newerPost.rawTags || []), ...(newerPost.tags || [])]}
                  fallbackText={newerPost.title}
                  decorative={true}
                  variant="thumbnail"
                  className="w-24 sm:w-32 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-editorial-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 mb-1">
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform shrink-0" />
                    <span>Newer</span>
                    {newerPost.tags?.[0] && (
                      <span className="text-[#DC3B26] truncate">· {newerPost.tags[0]}</span>
                    )}
                  </div>
                  <p className="font-editorial text-base sm:text-lg font-medium leading-snug text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] transition-colors line-clamp-2">
                    {renderHighlightedTitle(newerPost.title, newerPost.titleHighlights)}
                  </p>
                </div>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}

            {olderPost && (
              <Link
                href={`/posts/${olderPost.slug}`}
                className="group p-3.5 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors flex items-center justify-between gap-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-editorial-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 mb-1">
                    <span>Older</span>
                    {olderPost.tags?.[0] && (
                      <span className="text-[#DC3B26] truncate">· {olderPost.tags[0]}</span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                  <p className="font-editorial text-base sm:text-lg font-medium leading-snug text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] transition-colors line-clamp-2">
                    {renderHighlightedTitle(olderPost.title, olderPost.titleHighlights)}
                  </p>
                </div>
                <SketchyImage
                  src={olderPost.coverImage}
                  tags={[...(olderPost.rawTags || []), ...(olderPost.tags || [])]}
                  fallbackText={olderPost.title}
                  decorative={true}
                  variant="thumbnail"
                  className="w-24 sm:w-32 shrink-0"
                />
              </Link>
            )}
          </div>
        </nav>
      )}

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <div className="space-y-3">
          <p className="font-editorial-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
            Related Articles
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {relatedPosts.map((rp) => (
              <Link
                key={rp.slug}
                href={`/posts/${rp.slug}`}
                className="group p-3 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/30 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors flex flex-col gap-2.5"
              >
                <SketchyImage
                  src={rp.coverImage}
                  tags={[...(rp.rawTags || []), ...(rp.tags || [])]}
                  fallbackText={rp.title}
                  decorative={true}
                  variant="thumbnail"
                  className="w-full"
                />
                <div>
                  <span className="block font-editorial-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                    {rp.tags?.[0] || "Article"} · {rp.readingTime || 1} min
                  </span>
                  <span className="font-editorial text-base font-medium leading-snug text-zinc-900 dark:text-zinc-100 group-hover:text-[#DC3B26] transition-colors line-clamp-2">
                    {renderHighlightedTitle(rp.title, rp.titleHighlights)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

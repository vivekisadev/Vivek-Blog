"use client"

import { useEffect, useMemo, useState } from "react"
import { useLike } from "@/hooks/use-like"
import { Heart, Share2, Copy, Check, Twitter, MessagesSquare } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { TitleHighlight } from "@/lib/title-highlights"

interface LikeShareButtonsProps {
  id: string
  title: string
  excerpt: string
  initialLikes?: number
  date?: string
  readingTime?: number
  tags?: string[]
  coverImage?: string
  titleHighlights?: TitleHighlight[]
}

export function LikeShareButtons({
  id,
  title,
  excerpt,
  initialLikes,
  date,
  readingTime,
  tags,
  coverImage,
  titleHighlights,
}: LikeShareButtonsProps) {
  const [postUrl, setPostUrl] = useState("")
  const { liked, likeCount, toggleLike } = useLike(id, initialLikes)
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const [previewError, setPreviewError] = useState(false)

  useEffect(() => {
    setPostUrl(window.location.href)
  }, [id])

  const cleanExcerpt = useMemo(() => {
    const stripped = (excerpt || "")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/[#*`~_>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
    return stripped.length > 130 ? `${stripped.slice(0, 130).trimEnd()}...` : stripped
  }, [excerpt])

  const ogImageUrl = useMemo(() => {
    if (id) {
      return `/og/${encodeURIComponent(id)}.jpg?v=2`
    }
    const params = new URLSearchParams({ title })
    if (cleanExcerpt) params.set("excerpt", cleanExcerpt)
    if (date) params.set("date", date)
    if (readingTime) params.set("readingTime", String(readingTime))
    if (tags && tags.length > 0) params.set("tags", tags.join(","))
    if (coverImage && !coverImage.startsWith("data:")) params.set("cover", coverImage)
    if (titleHighlights && titleHighlights.length > 0) {
      params.set("highlights", JSON.stringify(titleHighlights))
    }
    return `/api/og.png?${params.toString()}`
  }, [title, id, cleanExcerpt, date, readingTime, tags, coverImage, titleHighlights])

  useEffect(() => {
    setPreviewLoaded(false)
    setPreviewError(false)
  }, [ogImageUrl, open])

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(postUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy", err)
    }
  }

  const shareToTwitter = () => {
    let twitterShareUrl = postUrl
    try {
      const parsed = new URL(postUrl)
      parsed.searchParams.set("x", "2")
      twitterShareUrl = parsed.toString()
    } catch {
      // Fallback if postUrl is relative or unavailable
    }
    window.open(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(twitterShareUrl)}&text=${encodeURIComponent(title)}`,
      "_blank"
    )
  }

  const shareToWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(postUrl)}`, "_blank")
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <button
          onClick={toggleLike}
          className={`group transition-transform duration-200 hover:scale-110 active:scale-95 ${
            liked
              ? "text-red-500"
              : "text-zinc-400 hover:text-red-400 dark:text-zinc-500 dark:hover:text-red-400"
          }`}
          aria-label="Like post"
        >
          <Heart className={`w-4 h-4 transition-colors duration-200 ${liked ? "fill-current" : ""}`} />
        </button>
        <span className={liked ? "text-red-500" : "text-zinc-500 dark:text-zinc-400"}>
          {likeCount}
        </span>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            className="group text-zinc-400 dark:text-zinc-500 transition-all duration-200 hover:scale-110 active:scale-95 hover:text-[#DC3B26] dark:hover:text-[#E85D48] flex items-center"
            aria-label="Share post"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg bg-[#FDFBF7] dark:bg-zinc-950 border-[#E5E0D5] dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-900 dark:text-zinc-100">Share this post</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-5 py-1">
            <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-xl border border-[#E5E0D5] dark:border-zinc-800 shadow-sm bg-[#F8F6F1] dark:bg-zinc-900">
              {!previewLoaded && !previewError && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-zinc-400 animate-pulse">
                  Preparing preview card…
                </div>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ogImageUrl}
                alt="Post preview card"
                onLoad={() => setPreviewLoaded(true)}
                onError={() => setPreviewError(true)}
                className={`object-cover w-full h-full transition-opacity duration-200 ${
                  previewLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
              {previewError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8F6F1] dark:bg-zinc-900">
                  <span className="font-bold text-lg text-zinc-900 dark:text-zinc-100">
                    Vivek<span className="text-[#FF6B00]">.</span>
                  </span>
                  <span className="mt-1 text-sm font-editorial text-zinc-700 dark:text-zinc-300 line-clamp-2">
                    {title}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Input
                readOnly
                value={postUrl}
                className="flex-1 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
              />
              <Button
                size="icon"
                onClick={copyToClipboard}
                variant="secondary"
                className="shrink-0 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
              >
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={shareToTwitter}
                className="w-full border-zinc-200 dark:border-zinc-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400"
              >
                <Twitter className="mr-2 h-4 w-4" />
                Twitter
              </Button>
              <Button
                variant="outline"
                onClick={shareToWhatsApp}
                className="w-full border-zinc-200 dark:border-zinc-800 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-600 dark:hover:text-green-400"
              >
                <MessagesSquare className="mr-2 h-4 w-4" />
                WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

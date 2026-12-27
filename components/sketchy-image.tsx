"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { resolvePosterFromTags } from "@/lib/poster-resolver"

export function getSlugFallbackIndex(slug: string): number {
  let hash = 0
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0
  }
  return hash
}

export function SketchyFilterDefs() {
  return null
}

interface SketchyImageProps {
  src?: string | null
  tags?: readonly string[] | null
  fallbackText?: string
  alt?: string
  decorative?: boolean
  className?: string
  variant?: "hero" | "thumbnail"
  fallbackIndex?: number
}

export function SketchyImage({
  src,
  tags,
  fallbackText,
  alt = "",
  decorative = true,
  className,
  variant = "thumbnail",
}: SketchyImageProps) {
  const [customFailed, setCustomFailed] = useState(false)

  useEffect(() => {
    setCustomFailed(false)
  }, [src])

  const hasCustomCover = Boolean(src && !customFailed)
  const fallbackPoster = resolvePosterFromTags(tags, fallbackText)
  const effectiveSrc = hasCustomCover ? (src as string) : fallbackPoster
  const imgAlt = decorative ? "" : alt

  if (hasCustomCover) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-xl flex items-center justify-center",
          className
        )}
      >
        <img
          src={effectiveSrc}
          alt={imgAlt}
          aria-hidden={decorative || undefined}
          width={640}
          height={320}
          loading={variant === "hero" ? "eager" : "lazy"}
          decoding="async"
          onError={() => setCustomFailed(true)}
          className={cn(
            "block w-full h-auto object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.01]",
            variant === "hero" ? "max-h-[420px]" : "max-h-full"
          )}
        />
      </div>
    )
  }

  // Category/tag-matched 640x320 warm-ivory poster illustration (no extra borders or shadows)
  return (
    <div
      className={cn(
        "relative overflow-hidden aspect-[2/1] rounded-lg dark:bg-[#F8F6F1] flex items-center justify-center",
        className
      )}
    >
      <img
        src={fallbackPoster}
        alt={imgAlt}
        aria-hidden={decorative || undefined}
        width={640}
        height={320}
        loading={variant === "hero" ? "eager" : "lazy"}
        decoding="async"
        className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-[1.015]"
      />
    </div>
  )
}

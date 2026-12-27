import { NextRequest } from "next/server"
import { parseTitleHighlights } from "@/lib/title-highlights"
import { renderOgImageResponse } from "@/lib/og-renderer"

export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const formatParam = (searchParams.get("format") || "jpeg").toLowerCase()
    const format = formatParam === "png" ? "png" : "jpeg"

    return await renderOgImageResponse({
      title: searchParams.get("title") || undefined,
      excerpt: searchParams.get("excerpt") || undefined,
      date: searchParams.get("date") || undefined,
      readingTime: searchParams.get("readingTime") || undefined,
      slug: searchParams.get("slug") || undefined,
      tags: (searchParams.get("tags") || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      cover: searchParams.get("cover") || undefined,
      highlights: parseTitleHighlights(searchParams.get("highlights")),
      format,
    })
  } catch (e: any) {
    console.error("Failed to generate OG image:", e)
    return new Response(`Failed to generate image: ${e?.message || "Unknown error"}`, {
      status: 500,
    })
  }
}

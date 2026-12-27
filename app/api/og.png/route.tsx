import React from "react"
import fs from "fs/promises"
import path from "path"
import sharp from "sharp"
import { ImageResponse } from "next/og"
import { NextRequest } from "next/server"
import prisma from "@/lib/prisma"
import { resolvePosterFromTags } from "@/lib/poster-resolver"
import { parseTitleHighlights, type TitleHighlight } from "@/lib/title-highlights"

export const runtime = "nodejs"

interface StyledWord {
  word: string
  color?: string
  italic?: boolean
}

function sanitizePlainText(input: string, maxLen: number): string {
  const cleaned = input
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*`~_>]/g, "")
    .replace(/\s+/g, " ")
    .trim()

  if (cleaned.length <= maxLen) return cleaned
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`
}

function buildStyledWords(title: string, highlights: TitleHighlight[]): StyledWord[] {
  const valid = highlights
    .filter((h) => h.end > h.start && h.start >= 0 && h.start < title.length)
    .map((h) => ({
      ...h,
      start: Math.max(0, Math.min(title.length, h.start)),
      end: Math.max(0, Math.min(title.length, h.end)),
    }))
    .sort((a, b) => a.start - b.start)

  if (valid.length === 0) {
    const rawWords = title.trim().split(/\s+/).filter(Boolean)
    if (rawWords.length <= 1) {
      return rawWords.map((w) => ({ word: w }))
    }
    return rawWords.map((w, idx) =>
      idx === rawWords.length - 1
        ? { word: w, color: "#DC3B26", italic: true }
        : { word: w }
    )
  }

  const segments: Array<{ text: string; color?: string; italic?: boolean }> = []
  let cursor = 0
  for (const h of valid) {
    const start = Math.max(cursor, h.start)
    if (start > cursor) {
      segments.push({ text: title.slice(cursor, start) })
    }
    if (h.end > start) {
      segments.push({
        text: title.slice(start, h.end),
        color: h.color,
        italic: true,
      })
      cursor = h.end
    }
  }
  if (cursor < title.length) {
    segments.push({ text: title.slice(cursor) })
  }

  const out: StyledWord[] = []
  for (const seg of segments) {
    const parts = seg.text.split(/\s+/).filter(Boolean)
    for (const p of parts) {
      out.push({ word: p, color: seg.color, italic: seg.italic })
    }
  }
  return out
}

const fontCache = new Map<string, ArrayBuffer>()

async function loadGoogleFont(
  family: string,
  weight: number,
  italic: boolean
): Promise<ArrayBuffer | null> {
  const cacheKey = `${family}:${weight}:${italic ? "i" : "n"}`
  const cached = fontCache.get(cacheKey)
  if (cached) return cached

  try {
    const spec = italic ? `ital,wght@1,${weight}` : `wght@${weight}`
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:${spec}&display=swap`
    const css = await fetch(cssUrl, {
      headers: {
        // Older Safari UA guarantees TTF/WOFF1 instead of WOFF2 (Satori requires TTF/OTF/WOFF1)
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
    }).then((r) => r.text())

    const match =
      css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:opentype|truetype|woff)['"]\)/) ||
      css.match(/src:\s*url\((https:\/\/[^)]+\.(?:ttf|otf|woff))\)/i)
    if (!match?.[1]) return null

    const fontUrl = match[1].replace(/^['"]|['"]$/g, "")
    const buf = await fetch(fontUrl).then((r) => r.arrayBuffer())
    if (buf.byteLength > 0) {
      fontCache.set(cacheKey, buf)
      return buf
    }
    return null
  } catch {
    return null
  }
}

async function resolveImageBuffer(source: string): Promise<Buffer | null> {
  if (!source) return null

  try {
    if (source.startsWith("data:")) {
      const match = source.match(/^data:[^;]+;base64,(.+)$/)
      if (!match?.[1]) return null
      return Buffer.from(match[1], "base64")
    }

    if (source.startsWith("/api/images/")) {
      const id = source.replace("/api/images/", "").split("?")[0].trim()
      if (!id) return null
      const record = await prisma.simulation.findUnique({ where: { id } })
      if (!record?.content) return null
      const match = record.content.match(/^data:[^;]+;base64,(.+)$/)
      if (!match?.[1]) return null
      return Buffer.from(match[1], "base64")
    }

    if (source.startsWith("/")) {
      const cleanRel = decodeURIComponent(source.split("?")[0]).replace(/^\/+/, "")
      const filePath = path.join(process.cwd(), "public", cleanRel)
      return await fs.readFile(filePath)
    }

    if (source.startsWith("http://") || source.startsWith("https://")) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5000)
      try {
        const res = await fetch(source, { signal: controller.signal })
        if (!res.ok) return null
        return Buffer.from(await res.arrayBuffer())
      } finally {
        clearTimeout(timer)
      }
    }
  } catch {
    return null
  }

  return null
}

async function toPngDataUri(
  source: string,
  width: number,
  height: number,
  fit: "contain" | "cover"
): Promise<string | null> {
  const rawBuffer = await resolveImageBuffer(source)
  if (!rawBuffer) return null

  try {
    const pngBuffer = await sharp(rawBuffer)
      .resize({
        width,
        height,
        fit: fit === "cover" ? "cover" : "inside",
        withoutEnlargement: fit !== "cover",
      })
      .png({ quality: 90, compressionLevel: 8 })
      .toBuffer()

    return `data:image/png;base64,${pngBuffer.toString("base64")}`
  } catch {
    return null
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)

    const rawTitle = searchParams.get("title") || "Writing on software, AI & building less."
    const title = sanitizePlainText(rawTitle, 110)
    const rawExcerpt =
      searchParams.get("excerpt") ||
      "Engineering notes, deep dives, and essays by Vivek Verma."
    const excerpt = sanitizePlainText(rawExcerpt, 145)
    const date = (searchParams.get("date") || "").trim()
    const readingTime = (searchParams.get("readingTime") || "").trim()
    const slug = (searchParams.get("slug") || "").trim()
    const tagsParam = searchParams.get("tags") || ""
    let tags = tagsParam
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
    let coverSource = searchParams.get("cover")?.trim() || ""
    let highlights = parseTitleHighlights(searchParams.get("highlights"))

    // If a DB post has an inline data: coverImage (omitted from query string) or missing metadata, recover by slug
    if (slug && (!coverSource || (highlights.length === 0 && !searchParams.get("highlights")))) {
      try {
        const dbPost = await prisma.post.findFirst({
          where: {
            OR: [
              { slug },
              { id: Number.isNaN(Number.parseInt(slug, 10)) ? -1 : Number.parseInt(slug, 10) },
            ],
          },
          select: { content: true, tags: true },
        })
        if (dbPost) {
          if (!coverSource) {
            const coverMatch = dbPost.content.match(/<!--\s*coverImage:\s*([^\s>]+)\s*-->/i)
            if (coverMatch?.[1]) coverSource = coverMatch[1]
          }
          if (highlights.length === 0) {
            const hlMatch = dbPost.content.match(/<!--\s*titleHighlights:\s*(\[[^\]]*\])\s*-->/i)
            if (hlMatch?.[1]) highlights = parseTitleHighlights(hlMatch[1])
          }
          if (tags.length === 0 && dbPost.tags?.length) {
            tags = dbPost.tags
          }
        }
      } catch {
        // Ignore DB lookup fallback errors
      }
    }

    const primaryTag = (tags[0] || "ESSAY").toUpperCase()
    const styledWords = buildStyledWords(title, highlights)
    const displayUrl = slug
      ? `blogs.thisisvivek.in/posts/${slug}`
      : "blogs.thisisvivek.in"

    const fallbackPosterPath = resolvePosterFromTags(tags, title, excerpt)

    const [
      primaryVisualDataUri,
      avatarDataUri,
      serifRegular,
      serifItalic,
      sansMedium,
      sansSemiBold,
      sansExtraBold,
    ] = await Promise.all([
      toPngDataUri(coverSource || fallbackPosterPath, 760, 500, "contain"),
      toPngDataUri("/viveklogo.jpg", 96, 96, "cover"),
      loadGoogleFont("Newsreader", 500, false),
      loadGoogleFont("Newsreader", 400, true),
      loadGoogleFont("Inter", 500, false),
      loadGoogleFont("Inter", 600, false),
      loadGoogleFont("Inter", 800, false),
    ])

    const visualDataUri =
      primaryVisualDataUri ||
      (coverSource ? await toPngDataUri(fallbackPosterPath, 760, 500, "contain") : null) ||
      (await toPngDataUri("/posters/dev.webp", 760, 500, "contain"))

    const fonts: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"] = []
    if (serifRegular) {
      fonts.push({ name: "Newsreader", data: serifRegular, weight: 500, style: "normal" })
    }
    if (serifItalic) {
      fonts.push({ name: "Newsreader", data: serifItalic, weight: 400, style: "italic" })
    }
    if (sansMedium) {
      fonts.push({ name: "Inter", data: sansMedium, weight: 500, style: "normal" })
    }
    if (sansSemiBold) {
      fonts.push({ name: "Inter", data: sansSemiBold, weight: 600, style: "normal" })
    }
    if (sansExtraBold) {
      fonts.push({ name: "Inter", data: sansExtraBold, weight: 800, style: "normal" })
    }

    const hasNewsreader = Boolean(serifRegular || serifItalic)
    const hasInter = Boolean(sansMedium || sansSemiBold || sansExtraBold)
    const fontSize = title.length > 82 ? 38 : title.length > 54 ? 46 : 56
    const metaParts: string[] = []
    if (date) metaParts.push(date)
    if (readingTime) metaParts.push(`${readingTime} min read`)
    const metaLine = metaParts.join("  ·  ")

    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#F8F6F1",
            padding: "44px 56px",
            border: "12px solid #EFECE4",
            fontFamily: hasInter ? "Inter, sans-serif" : "sans-serif",
          }}
        >
          {/* Top Branding Row */}
          <div
            style={{
              display: "flex",
              width: "100%",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #E5E0D5",
              paddingBottom: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  fontSize: 34,
                  fontWeight: 800,
                  color: "#18181B",
                  letterSpacing: "-0.03em",
                }}
              >
                <span>Vivek</span>
                <span style={{ color: "#FF6B00" }}>.</span>
              </div>
              <span style={{ color: "#D4D0C5", fontSize: 22 }}>|</span>
              <span
                style={{
                  fontSize: 15,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#71717A",
                  fontWeight: 600,
                }}
              >
                Blogs by Vivek Verma
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                padding: "6px 14px",
                borderRadius: "9999px",
                backgroundColor: "#EFECE4",
                border: "1px solid #E2DDD1",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#DC3B26">
                <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
              </svg>
              <span
                style={{
                  fontSize: 14,
                  letterSpacing: "0.13em",
                  textTransform: "uppercase",
                  color: "#27272A",
                  fontWeight: 600,
                }}
              >
                {primaryTag}
              </span>
            </div>
          </div>

          {/* Center Content: Highlighted Title + Excerpt + Cover/Poster */}
          <div
            style={{
              display: "flex",
              width: "100%",
              flex: 1,
              alignItems: "center",
              justifyContent: "space-between",
              gap: "36px",
              padding: "16px 0",
            }}
          >
            {/* Left Column */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                width: "57%",
                gap: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  fontFamily: hasNewsreader ? "Newsreader, Georgia, serif" : "Georgia, serif",
                  fontSize,
                  lineHeight: 1.14,
                  letterSpacing: "-0.02em",
                  color: "#18181B",
                  columnGap: "12px",
                  rowGap: "3px",
                }}
              >
                {styledWords.map((item, idx) => (
                  <span
                    key={idx}
                    style={{
                      color: item.color || "#18181B",
                      fontStyle: item.italic ? "italic" : "normal",
                      fontWeight: item.italic ? 400 : 500,
                    }}
                  >
                    {item.word}
                  </span>
                ))}
              </div>

              {excerpt ? (
                <div
                  style={{
                    display: "flex",
                    fontSize: 20,
                    lineHeight: 1.45,
                    color: "#52525B",
                    fontWeight: 500,
                  }}
                >
                  <span>{excerpt}</span>
                </div>
              ) : null}

              {metaLine ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontSize: 16,
                    color: "#71717A",
                    fontWeight: 500,
                  }}
                >
                  <span>{metaLine}</span>
                </div>
              ) : null}
            </div>

            {/* Right Column: Post Cover or Generic Category Poster */}
            <div
              style={{
                display: "flex",
                width: "40%",
                height: "256px",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "20px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #E5E0D5",
                padding: "10px",
                overflow: "hidden",
              }}
            >
              {visualDataUri ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={visualDataUri}
                  alt=""
                  width={398}
                  height={234}
                  style={{
                    width: "398px",
                    height: "234px",
                    objectFit: "contain",
                    borderRadius: "14px",
                  }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 32,
                    fontWeight: 800,
                    color: "#18181B",
                  }}
                >
                  <span>Vivek</span>
                  <span style={{ color: "#FF6B00" }}>.</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Section: Dotted Line + URL + Posted by Vivek Verma */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              gap: "16px",
            }}
          >
            <svg width="1064" height="4" viewBox="0 0 1064 4">
              <line
                x1="2"
                y1="2"
                x2="1062"
                y2="2"
                stroke="#CEC8B8"
                strokeWidth="2.5"
                strokeDasharray="2 9"
                strokeLinecap="round"
              />
            </svg>

            <div
              style={{
                display: "flex",
                width: "100%",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 17,
                color: "#71717A",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontWeight: 500,
                  color: "#52525B",
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#DC3B26"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
                <span>{displayUrl}</span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "7px 12px 7px 18px",
                  borderRadius: "9999px",
                  backgroundColor: "#EFECE4",
                  border: "1px solid #DFDAD0",
                  color: "#52525B",
                  fontSize: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span style={{ fontWeight: 500 }}>Posted by</span>
                  <span style={{ color: "#18181B", fontWeight: 600 }}>Vivek Verma</span>
                </div>
                {avatarDataUri ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarDataUri}
                    alt="Vivek Verma"
                    width={34}
                    height={34}
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "9999px",
                      objectFit: "cover",
                      border: "1px solid #D4D0C5",
                    }}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers: {
          "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        },
        ...(fonts.length > 0 ? { fonts } : {}),
      }
    )
  } catch (e: any) {
    console.error("Failed to generate OG image:", e)
    return new Response(`Failed to generate image: ${e?.message || "Unknown error"}`, {
      status: 500,
    })
  }
}

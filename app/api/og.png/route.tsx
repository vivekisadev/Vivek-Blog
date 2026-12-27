import { ImageResponse } from "@vercel/og"
import { NextRequest } from "next/server"
import { resolvePosterFromTags } from "@/lib/poster-resolver"
import { parseTitleHighlights, type TitleHighlight } from "@/lib/title-highlights"

export const runtime = "edge"

interface StyledWord {
  word: string
  color?: string
  italic?: boolean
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

async function loadGoogleFont(family: string, weight: number, italic: boolean) {
  try {
    const spec = italic ? `ital,wght@1,${weight}` : `wght@${weight}`
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:${spec}&display=swap`
    const css = await fetch(cssUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
    }).then((r) => r.text())

    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:opentype|truetype|woff)['"]\)/)
    if (!match?.[1]) return null
    return await fetch(match[1]).then((r) => r.arrayBuffer())
  } catch {
    return null
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)

    const title = (searchParams.get("title") || "The art of building less.").slice(0, 110)
    const excerpt = (
      searchParams.get("excerpt") ||
      "Engineering notes, deep dives, and essays by Vivek Verma."
    ).slice(0, 145)
    const date = searchParams.get("date") || ""
    const readingTime = searchParams.get("readingTime") || "3"
    const slug = (searchParams.get("slug") || "").trim()
    const tagsParam = searchParams.get("tags") || ""
    const tags = tagsParam
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
    const coverParam = searchParams.get("cover")?.trim() || ""
    const highlights = parseTitleHighlights(searchParams.get("highlights"))

    const primaryTag = (tags[0] || "ESSAY").toUpperCase()
    const styledWords = buildStyledWords(title, highlights)
    const displayUrl = slug
      ? `blogs.thisisvivek.in/posts/${slug}`
      : "blogs.thisisvivek.in"

    let visualUrl = ""
    if (coverParam) {
      visualUrl = coverParam.startsWith("/")
        ? new URL(coverParam, req.url).toString()
        : coverParam
    } else {
      const posterPath = resolvePosterFromTags(tags, title)
      visualUrl = new URL(posterPath, req.url).toString()
    }

    const avatarUrl = new URL("/viveklogo.jpg", req.url).toString()

    const [serifRegular, serifItalic] = await Promise.all([
      loadGoogleFont("Newsreader", 500, false),
      loadGoogleFont("Newsreader", 400, true),
    ])

    const fonts: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"] = []
    if (serifRegular) {
      fonts.push({
        name: "Newsreader",
        data: serifRegular,
        weight: 500,
        style: "normal",
      })
    }
    if (serifItalic) {
      fonts.push({
        name: "Newsreader",
        data: serifItalic,
        weight: 400,
        style: "italic",
      })
    }

    const fontSize = title.length > 78 ? 40 : title.length > 52 ? 48 : 58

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
            padding: "46px 58px",
            border: "12px solid #EFECE4",
            fontFamily: "Inter, system-ui, sans-serif",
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
                  fontSize: 16,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#71717A",
                  fontWeight: 500,
                }}
              >
                Blogs by Vivek Verma
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: 17,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#71717A",
              }}
            >
              <span style={{ color: "#DC3B26", fontSize: 20 }}>✦</span>
              <span style={{ color: "#27272A", fontWeight: 600 }}>{primaryTag}</span>
            </div>
          </div>

          {/* Center Main Content: Highlighted Title + Excerpt + Poster/Cover */}
          <div
            style={{
              display: "flex",
              width: "100%",
              flex: 1,
              alignItems: "center",
              justifyContent: "space-between",
              gap: "38px",
              padding: "16px 0",
            }}
          >
            {/* Left: Title + Excerpt */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                width: "57%",
                gap: "18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  fontFamily: fonts.length > 0 ? "Newsreader, Georgia, serif" : "Georgia, serif",
                  fontSize,
                  lineHeight: 1.12,
                  letterSpacing: "-0.02em",
                  color: "#18181B",
                  columnGap: "12px",
                  rowGap: "2px",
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

              {excerpt && (
                <div
                  style={{
                    display: "flex",
                    fontSize: 21,
                    lineHeight: 1.45,
                    color: "#52525B",
                  }}
                >
                  {excerpt}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  fontSize: 17,
                  color: "#71717A",
                }}
              >
                {date ? <span>{date}</span> : null}
                {date && readingTime ? <span style={{ color: "#D4D0C5" }}>·</span> : null}
                {readingTime ? <span>{readingTime} min read</span> : null}
              </div>
            </div>

            {/* Right: Cover Image or Generic Category Poster */}
            <div
              style={{
                display: "flex",
                width: "40%",
                height: "280px",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "20px",
                overflow: "hidden",
                backgroundColor: "#F8F6F1",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={visualUrl}
                alt=""
                width={420}
                height={265}
                style={{
                  width: "420px",
                  height: "265px",
                  objectFit: "contain",
                  borderRadius: "16px",
                }}
              />
            </div>
          </div>

          {/* Dotted Separator */}
          <div
            style={{
              display: "flex",
              width: "100%",
              borderTop: "2px dotted #D4CFC2",
              marginBottom: "18px",
            }}
          />

          {/* Bottom Row: Post URL + Posted by Pill */}
          <div
            style={{
              display: "flex",
              width: "100%",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 18,
              color: "#71717A",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontWeight: 500,
                color: "#52525B",
              }}
            >
              <span style={{ color: "#DC3B26" }}>↗</span>
              <span>{displayUrl}</span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "8px 14px 8px 18px",
                borderRadius: "9999px",
                backgroundColor: "#EFECE4",
                border: "1px solid #DFDAD0",
                color: "#52525B",
              }}
            >
              <span>
                Posted by <strong style={{ color: "#18181B", fontWeight: 600 }}>Vivek Verma</strong>
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarUrl}
                alt="Vivek Verma"
                width={34}
                height={34}
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "1px solid #D4D0C5",
                }}
              />
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        ...(fonts.length > 0 ? { fonts } : {}),
      }
    )
  } catch (e: any) {
    console.error("Failed to generate OG image:", e)
    return new Response("Failed to generate image", { status: 500 })
  }
}

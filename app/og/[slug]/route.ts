import fs from "fs"
import path from "path"
import matter from "gray-matter"
import { NextRequest } from "next/server"
import prisma from "@/lib/prisma"
import { parseTitleHighlights } from "@/lib/title-highlights"
import { renderOgImageResponse, sanitizeOgText, type OgRenderInput } from "@/lib/og-renderer"

export const runtime = "nodejs"

const STATIC_PAGES: Record<string, Omit<OgRenderInput, "format">> = {
  home: {
    title: "Writing on software, AI & building less.",
    excerpt: "Personal blog, technical articles, and engineering notes by Vivek Verma.",
    tags: ["ai", "engineering"],
    slug: "home",
  },
  about: {
    title: "About Vivek Verma",
    excerpt: "Software Engineer, Writer, and Creator of Blogs by Vivek Verma.",
    tags: ["dev-life"],
    cover: "/viveklogo.jpg",
    slug: "about",
  },
  archive: {
    title: "Complete Writing Archive",
    excerpt: "Every article, essay, and engineering deep dive written by Vivek Verma.",
    tags: ["architecture"],
    cover: "/headers/archive-header.webp",
    slug: "archive",
  },
  notes: {
    title: "My Logs & Engineering Notes",
    excerpt: "Daily observations, experiments, and notes from the workbench by Vivek Verma.",
    tags: ["dev"],
    cover: "/headers/logs-header.jpg",
    slug: "notes",
  },
  changelog: {
    title: "Changelog & Architecture Fixes",
    excerpt: "Engineering changelog and architecture updates by Vivek Verma.",
    tags: ["architecture"],
    slug: "changelog",
  },
  books: {
    title: "Developer Library & Bookshelf",
    excerpt: "Curated interactive engineering books and reading notes by Vivek Verma.",
    tags: ["architecture"],
    slug: "books",
  },
}

function estimateReadingMinutes(markdown: string): number {
  const words = markdown
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]*>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.ceil(words / 225))
}

function formatOgDate(dateLike: string | Date): string {
  const d = new Date(dateLike)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

async function loadPostOgMeta(slug: string): Promise<Omit<OgRenderInput, "format"> | null> {
  // 1. Fast local Markdown frontmatter read (zero Shiki/remark overhead)
  try {
    const mdPath = path.join(process.cwd(), "content", "posts", `${slug}.md`)
    if (fs.existsSync(mdPath)) {
      const raw = fs.readFileSync(mdPath, "utf8")
      const { data, content } = matter(raw)
      return {
        title: data.title || slug,
        excerpt: sanitizeOgText(data.excerpt || content, 140),
        date: data.date ? formatOgDate(data.date) : "",
        readingTime: estimateReadingMinutes(content),
        slug,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        cover: data.coverImage || data.image || data.thumbnail || undefined,
        highlights: parseTitleHighlights(data.titleHighlights),
      }
    }
  } catch {
    // Continue to DB lookup
  }

  // 2. Fast DB metadata query (with 1 retry for Neon cold wakeups)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const dbPost = await prisma.post.findFirst({
        where: {
          OR: [
            { slug },
            { id: Number.isNaN(Number.parseInt(slug, 10)) ? -1 : Number.parseInt(slug, 10) },
          ],
        },
        select: {
          id: true,
          slug: true,
          title: true,
          content: true,
          tags: true,
          createdAt: true,
        },
      })

      if (!dbPost) return null

      const hlMatch = dbPost.content.match(/<!--\s*titleHighlights:\s*(\[[^\]]*\])\s*-->/i)
      const coverMatch = dbPost.content.match(/<!--\s*coverImage:\s*([^\s>]+)\s*-->/i)
      const cleanedBody = dbPost.content.replace(/<!--[\s\S]*?-->/g, " ").trim()

      return {
        title: dbPost.title,
        excerpt: sanitizeOgText(cleanedBody, 140),
        date: formatOgDate(dbPost.createdAt),
        readingTime: estimateReadingMinutes(cleanedBody),
        slug: dbPost.slug || String(dbPost.id),
        tags: dbPost.tags || [],
        cover: coverMatch?.[1] || undefined,
        highlights: hlMatch?.[1] ? parseTitleHighlights(hlMatch[1]) : [],
      }
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800))
      }
    }
  }

  return null
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const resolved = await params
    const rawSlug = decodeURIComponent(resolved.slug || "home")
    const isPng = rawSlug.toLowerCase().endsWith(".png")
    const cleanSlug = rawSlug.replace(/\.(?:jpe?g|png)$/i, "").trim() || "home"
    const format: "jpeg" | "png" = isPng ? "png" : "jpeg"

    if (STATIC_PAGES[cleanSlug]) {
      return await renderOgImageResponse({
        ...STATIC_PAGES[cleanSlug],
        format,
      })
    }

    const postMeta = await loadPostOgMeta(cleanSlug)
    if (postMeta) {
      return await renderOgImageResponse({
        ...postMeta,
        format,
      })
    }

    const { searchParams } = new URL(req.url)
    return await renderOgImageResponse({
      title: searchParams.get("title") || STATIC_PAGES.home.title,
      excerpt: searchParams.get("excerpt") || STATIC_PAGES.home.excerpt,
      tags: STATIC_PAGES.home.tags,
      slug: cleanSlug,
      format,
    })
  } catch (e: any) {
    console.error("Failed to generate /og/[slug] image:", e)
    return await renderOgImageResponse({
      ...STATIC_PAGES.home,
      format: "jpeg",
    })
  }
}

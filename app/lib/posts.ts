import fs from "fs"
import path from "path"
import matter from "gray-matter"
import { remark } from "remark"
import remarkGfm from "remark-gfm"
import remarkRehype from "remark-rehype"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import rehypeStringify from "rehype-stringify"
import rehypePrettyCode from "rehype-pretty-code"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"

const prettyCodeOptions: any = {
  theme: 'one-dark-pro',
  keepBackground: false,
}
import { Metadata } from "next"
import prisma from "@/lib/prisma"
import { AUTHOR_NAME, SITE_NAME, SITE_URL } from "@/lib/seo"
import { parseTitleHighlights, type TitleHighlight } from "@/lib/title-highlights"

export function calculateReadingTime(html: string): number {
  const plainText = html.replace(/<[^>]+>/g, ' ')
  const words = plainText.trim().split(/\s+/).filter(word => word.length > 0)
  
  const wordsTimeMin = words.length / 225
  
  const imageCount = (html.match(/<img /g) || []).length
  let imagesTimeSec = 0
  for (let i = 0; i < imageCount; i++) {
    imagesTimeSec += Math.max(12 - i, 3)
  }
  
  return Math.max(1, Math.ceil(wordsTimeMin + (imagesTimeSec / 60)))
}

const postsDirectory = path.join(process.cwd(), "content/posts")

try {
  if (!fs.existsSync(postsDirectory)) {
    fs.mkdirSync(postsDirectory, { recursive: true })
  }
} catch (error) {
  console.error("Unable to create posts directory:", error)
}

export interface PostData {
  id: string
  title: string
  titleHighlights?: TitleHighlight[]
  coverImage?: string
  date: string
  contentHtml: string
  tags?: string[]
  excerpt?: string
  readingTime?: number
}

export async function getAllPosts() {
  try {
    const fileNames = fs.existsSync(postsDirectory) ? fs.readdirSync(postsDirectory) : []
    const postMap = new Map<string, any>()

    const localPosts = fileNames
      .filter((fileName) => fileName.endsWith(".md"))
      .map((fileName) => {
        const id = fileName.replace(/\.md$/, "")
        const fullPath = path.join(postsDirectory, fileName)
        const fileContents = fs.readFileSync(fullPath, "utf8")
        const matterResult = matter(fileContents)

        return {
          id,
          title: matterResult.data.title || "No Title",
          date: matterResult.data.date || new Date().toISOString(),
          excerpt: matterResult.data.excerpt || "",
          tags: matterResult.data.tags || [],
          content: matterResult.content,
        }
      })

    localPosts.forEach((post) => postMap.set(post.id, post))

    try {
      const dbPosts = await prisma.post.findMany({ where: { published: true } })
      dbPosts.forEach((dbPost) => {
        const id = dbPost.slug || dbPost.id.toString()
        if (!postMap.has(id)) {
          const cleanedBody = dbPost.content.replace(/<!--[\s\S]*?-->/g, '').trim()
          const plainExcerpt = cleanedBody.replace(/[#*`~_>]/g, '').replace(/\s+/g, ' ').trim()
          postMap.set(id, {
            id,
            title: dbPost.title,
            date: dbPost.createdAt.toISOString(),
            excerpt: plainExcerpt.length > 150 ? plainExcerpt.substring(0, 150) + '...' : plainExcerpt,
            tags: dbPost.tags || [],
            content: cleanedBody,
          })
        }
      })
    } catch (error) {
      console.error('Error fetching posts from database:', error)
    }

    const allPostsData = Array.from(postMap.values())
    return allPostsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  } catch (error) {
    console.error("Obtaining all posts failed:", error)
    return []
  }
}

export async function getAllPostIds() {
  try {
    const fileNames = fs.existsSync(postsDirectory) ? fs.readdirSync(postsDirectory) : []
    const ids = new Set<string>()

    fileNames
      .filter((fileName) => fileName.endsWith(".md"))
      .forEach((fileName) => ids.add(fileName.replace(/\.md$/, "")))

    try {
      const dbPosts = await prisma.post.findMany({ where: { published: true } })
      dbPosts.forEach((dbPost) => {
        ids.add(dbPost.slug || dbPost.id.toString())
      })
    } catch (error) {
      console.error('Error fetching DB post ids:', error)
    }

    return Array.from(ids).map((id) => ({ params: { id } }))
  } catch (error) {
    console.error("Obtaining all post IDs failed:", error)
    return []
  }
}

export async function getPostById(id: string) {
  try {
    // 1. Try local file system
    const fullPath = path.join(postsDirectory, `${id}.md`)
    if (fs.existsSync(fullPath)) {
      const fileContents = fs.readFileSync(fullPath, "utf8")
      const matterResult = matter(fileContents)

      const processedContent = await remark()
        .use(remarkMath)
        .use(remarkGfm)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeKatex)
        .use(rehypeRaw)
        .use(rehypeSlug)
        .use(rehypePrettyCode, prettyCodeOptions)
        .use(rehypeStringify)
        .process(matterResult.content)
      const contentHtml = processedContent.toString()

      return {
        id,
        title: matterResult.data.title || "No Title",
        titleHighlights: parseTitleHighlights(matterResult.data.titleHighlights),
        coverImage:
          matterResult.data.coverImage ||
          matterResult.data.image ||
          matterResult.data.thumbnail ||
          undefined,
        date: matterResult.data.date || new Date().toISOString(),
        contentHtml,
        tags: matterResult.data.tags || [],
        excerpt: matterResult.data.excerpt || "",
        readingTime: calculateReadingTime(contentHtml),
        ...matterResult.data,
      } as PostData
    }

    // 2. Try database with simple retry mechanism for Neon cold starts
    let dbPost = null;
    let retries = 1;
    
    while (retries >= 0) {
      try {
        dbPost = await prisma.post.findFirst({
          where: {
            OR: [
              { slug: id },
              { id: isNaN(parseInt(id)) ? -1 : parseInt(id) }
            ]
          }
        });
        break; // Success
      } catch (dbError: any) {
        if (retries === 0) {
          console.error(`Database query failed for post ${id} after retries:`, dbError);
          // Instead of returning null and triggering a 404 immediately, we throw
          // to trigger a 500 Server Error if it's genuinely a DB failure
          throw new Error("Database connection failed"); 
        }
        console.log(`Database connection timeout or error. Retrying... (${retries} left)`);
        retries--;
        await new Promise(resolve => setTimeout(resolve, 2000)); // wait 2s before retry
      }
    }

      if (dbPost) {
      const hlMatch = dbPost.content.match(/<!--\s*titleHighlights:\s*(\[[^\]]*\])\s*-->/i)
      const coverMatch = dbPost.content.match(/<!--\s*coverImage:\s*([^\s>]+)\s*-->/i)
      const titleHighlights = hlMatch?.[1] ? parseTitleHighlights(hlMatch[1]) : []
      const coverImage = coverMatch?.[1] || undefined
      const cleanedBody = dbPost.content.replace(/<!--[\s\S]*?-->/g, '').trim()
      const plainExcerpt = cleanedBody.replace(/[#*`~_>]/g, '').replace(/\s+/g, ' ').trim()

        const processedContent = await remark()
          .use(remarkMath)
          .use(remarkGfm)
          .use(remarkRehype, { allowDangerousHtml: true })
          .use(rehypeKatex)
          .use(rehypeRaw)
          .use(rehypeSlug)
          .use(rehypePrettyCode, prettyCodeOptions)
          .use(rehypeStringify)
          .process(cleanedBody)
      const contentHtml = processedContent.toString()

      return {
        id: dbPost.slug || dbPost.id.toString(),
        title: dbPost.title,
        titleHighlights,
        coverImage,
        date: dbPost.createdAt.toISOString(),
        contentHtml,
        tags: dbPost.tags || [],
        excerpt: plainExcerpt.length > 150 ? plainExcerpt.substring(0, 150) + '...' : plainExcerpt,
        readingTime: calculateReadingTime(contentHtml),
      } as PostData
    }

    return null
  } catch (error) {
    console.error(`Getting blog posts ${id} failure:`, error)
    // If it's our explicitly thrown DB error, let it propagate to trigger a 500 error page
    if (error instanceof Error && error.message === "Database connection failed") {
      throw error;
    }
    return null
  }
}

export async function getPostsByYear() {
  const posts = await getAllPosts()
  const postsByYear: Record<string, typeof posts> = {}

  posts.forEach((post) => {
    const year = new Date(post.date).getFullYear().toString()
    if (!postsByYear[year]) {
      postsByYear[year] = []
    }
    postsByYear[year].push(post)
  })

  return postsByYear
}

export async function getPaginatedPosts(page: number = 1, pageSize: number = 5) {
  const posts = await getAllPosts();
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  
  return {
    posts: posts.slice(start, end),
    total: posts.length,
    currentPage: page,
    totalPages: Math.ceil(posts.length / pageSize)
  };
}

export async function getAllTags() {
  const posts = await getAllPosts()
  const tagCounts: Record<string, number> = {}

  posts.forEach((post) => {
    if (post.tags) {
      post.tags.forEach((tag: string | number) => {
        const tagStr = String(tag).trim()
        if (tagStr) {
          tagCounts[tagStr] = (tagCounts[tagStr] || 0) + 1
        }
      })
    }
  })

  return Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
}

export async function generateStaticParams() {
  const posts = await getAllPostIds()
  return posts.map((post) => ({
    id: post.params.id,
  }))
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const resolvedParams = await Promise.resolve(params)
  const post = await getPostById(resolvedParams.id)
  
  if (!post) {
    return {
      title: 'Post Not Found',
    }
  }

  const rawText = post.contentHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const description = post.excerpt
    ? post.excerpt.slice(0, 160)
    : `${rawText.slice(0, 155)}${rawText.length > 155 ? '...' : ''}`
  const url = `${SITE_URL}/posts/${resolvedParams.id}`
  const ogParams = new URLSearchParams({
    title: post.title,
    date: new Date(post.date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    readingTime: String(post.readingTime || 1),
  })
  if (post.tags && post.tags.length > 0) {
    ogParams.set('tags', post.tags.join(','))
  }
  if (post.coverImage && !post.coverImage.startsWith('data:')) {
    ogParams.set('cover', post.coverImage)
  }
  if (post.titleHighlights && post.titleHighlights.length > 0) {
    ogParams.set('highlights', JSON.stringify(post.titleHighlights))
  }
  if (description) {
    ogParams.set('excerpt', description.slice(0, 140))
  }
  ogParams.set('slug', resolvedParams.id)
  const ogImageUrl = `${SITE_URL}/api/og.png?${ogParams.toString()}`

  return {
    title: post.title,
    description: `${description} — Posted by ${AUTHOR_NAME}.`,
    keywords: [AUTHOR_NAME, `${AUTHOR_NAME} blog`, post.title, ...(post.tags || [])],
    authors: [{ name: AUTHOR_NAME, url: `${SITE_URL}/about` }],
    creator: AUTHOR_NAME,
    publisher: AUTHOR_NAME,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${post.title} | ${AUTHOR_NAME}`,
      description: `${description} — Posted by ${AUTHOR_NAME}.`,
      type: 'article',
      publishedTime: new Date(post.date).toISOString(),
      modifiedTime: new Date(post.date).toISOString(),
      authors: [AUTHOR_NAME],
      tags: post.tags,
      url,
      siteName: SITE_NAME,
      locale: 'en_US',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${post.title} — Posted by ${AUTHOR_NAME}`,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} | ${AUTHOR_NAME}`,
      description: `${description} — Posted by ${AUTHOR_NAME}.`,
      creator: '@vivekisadev',
      images: [ogImageUrl],
    },
  }
}


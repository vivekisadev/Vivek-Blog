import fs from "fs"
import path from "path"
import matter from "gray-matter"
import prisma from "@/lib/prisma"
import { inferPostTopics } from "@/lib/topics"
import { parseTitleHighlights } from "@/lib/title-highlights"

const cache = new Map<string, any>();

export async function getCachedData<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl: number = 5 * 60 * 1000 
): Promise<T> {
  const cached = cache.get(key);
  const now = Date.now();

  if (cached && now - cached.timestamp < ttl) {
    return cached.data;
  }

  const data = await fetchFn();
  cache.set(key, {
    data,
    timestamp: now
  });

  return data;
}

export function clearCache(key: string) {
  cache.delete(key);
}

export function clearAllCache() {
  cache.clear();
}

export async function preloadData() {
  return Promise.all([
  ])
} 

const postsDirectory = path.join(process.cwd(), "content/posts")

function extractExplicitCoverComment(content: string): string | undefined {
  const commentMatch = content.match(/<!--\s*coverImage:\s*([^\s>]+)\s*-->/i)
  return commentMatch?.[1] || undefined
}

function extractTitleHighlightsFromComment(content: string) {
  const match = content.match(/<!--\s*titleHighlights:\s*(\[[^\]]*\])\s*-->/i)
  return match?.[1] ? parseTitleHighlights(match[1]) : []
}

export async function getAllPostsMeta() {
  const fileNames = fs.existsSync(postsDirectory) ? fs.readdirSync(postsDirectory) : []
  const postMap = new Map<string, any>()

  return await getCachedData('all-posts-meta-v3', async () => {
    const localPosts = fileNames
      .filter((fileName) => fileName.endsWith(".md"))
      .map((fileName) => {
        const id = fileName.replace(/\.md$/, "")
        const fullPath = path.join(postsDirectory, fileName)
        const fileContents = fs.readFileSync(fullPath, "utf8")
        const matterResult = matter(fileContents)
        
        let rawTags = matterResult.data.tags || []
        const plainText = matterResult.content
          .replace(/<[^>]*>?/gm, ' ')
          .replace(/[#*`>_~\[\]]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
        const wordCount = plainText.split(/\s+/).filter(Boolean).length
        const readingTime = Math.max(1, Math.ceil(wordCount / 200))
        const title = matterResult.data.title || "Untitled"
        const tags = inferPostTopics(title, plainText, rawTags)
        const excerpt = matterResult.data.excerpt
          ? String(matterResult.data.excerpt)
          : plainText.length > 150
            ? `${plainText.slice(0, 150)}...`
            : plainText
        const coverImage =
          matterResult.data.coverImage ||
          matterResult.data.image ||
          matterResult.data.thumbnail ||
          extractExplicitCoverComment(matterResult.content)
        const titleHighlights = parseTitleHighlights(matterResult.data.titleHighlights)

        return {
          id,
          slug: id,
          title,
          titleHighlights,
          date: matterResult.data.date ? new Date(matterResult.data.date).toISOString() : new Date().toISOString(),
          excerpt,
          coverImage,
          tags,
          rawTags: Array.isArray(rawTags) ? rawTags.map(String) : [],
          readingTime,
        }
      })

    localPosts.forEach((post) => {
      postMap.set(post.id, post)
    })

    try {
      const dbPosts = await prisma.post.findMany({ where: { published: true } })
      dbPosts.forEach((dbPost) => {
        const id = dbPost.slug || dbPost.id.toString()
        if (!postMap.has(id)) {
          const rawTags = dbPost.tags || []
          const dbPlainText = dbPost.content
            .replace(/<[^>]*>?/gm, ' ')
            .replace(/[#*`>_~\[\]]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
          const tags = inferPostTopics(dbPost.title, dbPlainText, rawTags)
          const dbExcerpt = dbPlainText.length > 150 ? `${dbPlainText.slice(0, 150)}...` : dbPlainText
          const coverImage = extractExplicitCoverComment(dbPost.content)
          const titleHighlights = extractTitleHighlightsFromComment(dbPost.content)

          postMap.set(id, {
            id,
            slug: id,
            title: dbPost.title,
            titleHighlights,
            date: dbPost.createdAt.toISOString(),
            excerpt: dbExcerpt,
            coverImage,
            tags,
            rawTags: Array.isArray(rawTags) ? rawTags.map(String) : [],
            readingTime: Math.max(1, Math.ceil(dbPlainText.split(/\s+/).filter(Boolean).length / 200)),
          })
        }
      })
    } catch (error) {
      console.error('Error fetching posts from database:', error)
    }

    const posts = Array.from(postMap.values())
    posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return posts
  }, 60000); // 1 minute TTL instead of 0
}

export function getTagsFromPosts(posts: any[]) {
  const tagCounts: Record<string, number> = {}
  posts.forEach((post: any) => {
    if (Array.isArray(post.tags)) {
      post.tags.forEach((tag: string) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1
      })
    }
  })
  return Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count: Number(count) }))
    .sort((a, b) => b.count - a.count)
}

export async function getAllNotesMeta() {
  const notesDirectory = path.join(process.cwd(), "content/notes");
  const notes: any[] = [];

  return await getCachedData('all-notes-meta', async () => {
    if (fs.existsSync(notesDirectory)) {
      const fileNames = fs.readdirSync(notesDirectory);
      fileNames
        .filter((fileName) => fileName.endsWith(".md"))
        .forEach((fileName) => {
          const fullPath = path.join(notesDirectory, fileName);
          const fileContents = fs.readFileSync(fullPath, "utf8");
          const matterResult = matter(fileContents);
          notes.push({
            id: fileName.replace(/\.md$/, ""),
            content: matterResult.content,
            date: matterResult.data.date ? new Date(matterResult.data.date).toISOString() : new Date().toISOString(),
          });
        });
    }

    try {
      const dbNotes = await (prisma as any).note?.findMany?.();
      if (Array.isArray(dbNotes)) {
        dbNotes.forEach((dbNote: any) => {
          notes.push({
            id: dbNote.id.toString(),
            content: dbNote.content,
            date: dbNote.createdAt.toISOString(),
            isFromDb: true,
          });
        });
      }
    } catch (error) {
      console.error('Error fetching notes from database:', error);
    }

    notes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return notes;
  }, 60000); // 1 minute TTL instead of 0
}

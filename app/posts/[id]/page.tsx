import { getPostById } from "@/app/lib/posts"
import { formatDate } from "@/app/lib/utils"
import { notFound } from "next/navigation"
import { Footer } from "@/components/footer"
import { Layout } from "@/components/layout"
import { Tags } from "@/components/tag"
import { MarkdownContent } from "@/components/markdown-content"
import { Metadata } from 'next'
import { LikeShareButtons } from "@/components/like-share-buttons"
import { Clock, Calendar, MessageCircle } from "lucide-react"
import TextReveal from '@/components/forgeui/text-reveal'
import { ViewCounter } from "@/components/view-counter"
import prisma from "@/lib/prisma"
import { AdminControls } from "@/components/admin-controls"
import { Comments } from "@/components/comments"
import { PostNavigation } from "@/components/post-navigation"
import { getAllPostsMeta } from "@/lib/cache"
import { AUTHOR_NAME, getBlogPostingJsonLd } from "@/lib/seo"
import { renderHighlightedTitle } from "@/lib/title-highlights"
import Image from "next/image"
import Link from "next/link"


import { TableOfContents } from "@/components/table-of-contents"

export const dynamic = 'force-static'
export const revalidate = false 

export { generateMetadata } from "@/app/lib/posts"

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  const id = resolvedParams?.id
  
  if (!id) {
    notFound()
  }

  try {
    const post = await getPostById(id)

    if (!post) {
      notFound()
    }

    const readingTime = post.readingTime || 1
    
    const [viewCount, likeCount, commentCount, allPostsMeta] = await Promise.all([
      prisma.viewCount.findUnique({ where: { slug: id } }),
      prisma.likeCount.findUnique({ where: { slug: id } }),
      prisma.comment.count({ where: { slug: id } }),
      getAllPostsMeta(),
    ])
    
    const initialViews = viewCount?.count || 0
    const initialLikes = likeCount?.count || 0

    const currentIndex = allPostsMeta.findIndex((p) => p.slug === id)
    const newerPost = currentIndex > 0 ? allPostsMeta[currentIndex - 1] : null
    const olderPost =
      currentIndex >= 0 && currentIndex < allPostsMeta.length - 1
        ? allPostsMeta[currentIndex + 1]
        : null
    const postTagsSet = new Set(post.tags || [])
    const relatedPosts = allPostsMeta
      .filter((p) => p.slug !== id)
      .sort((a, b) => {
        const aScore = (a.tags || []).filter((t: string) => postTagsSet.has(t)).length
        const bScore = (b.tags || []).filter((t: string) => postTagsSet.has(t)).length
        return bScore - aScore
      })
      .slice(0, 3)

    return (
      <Layout>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getBlogPostingJsonLd(post)),
          }}
        />
        <div className="max-w-7xl mx-auto px-4 xl:px-8 flex gap-12 justify-center">
          <div className="flex-1 w-full max-w-3xl py-6 min-w-0">
            
          <article className="mt-8">
            <header className="mb-12 text-center">
              <div className="mb-6 flex justify-center flex-col items-center gap-4">
                {post.titleHighlights && post.titleHighlights.length > 0 ? (
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium tracking-normal text-zinc-800 dark:text-zinc-200 leading-snug">
                    {renderHighlightedTitle(post.title, post.titleHighlights, false)}
                  </h1>
                ) : (
                  <TextReveal
                    staggerDelay={0.05}
                    text={post.title}
                    className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.5rem] font-bold tracking-normal text-zinc-800 dark:text-zinc-200 leading-snug"
                  />
                )}
                <AdminControls type="post" id={id} />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                <Link
                  href="/about"
                  rel="author"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/70 text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
                >
                  <span className="text-xs font-medium">
                    Posted by <span className="font-semibold text-zinc-900 dark:text-zinc-100">{AUTHOR_NAME}</span>
                  </span>
                  <Image
                    src="/viveklogo.jpg"
                    alt={AUTHOR_NAME}
                    width={20}
                    height={20}
                    className="rounded-full object-cover w-5 h-5"
                  />
                </Link>
                <span>•</span>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <time dateTime={new Date(post.date).toISOString()}>{formatDate(post.date)}</time>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>{readingTime} min read</span>
                </div>
                <span>•</span>
                <ViewCounter slug={id} increment={true} initialViews={initialViews} />
                <span>•</span>
                <div className="flex items-center gap-1.5" title={`${commentCount} comments`}>
                  <MessageCircle className="w-4 h-4" />
                  <span>{commentCount}</span>
                </div>
                <span>•</span>
                <LikeShareButtons 
                  id={post.id} 
                  title={post.title} 
                  excerpt={post.excerpt || ""} 
                  initialLikes={initialLikes} 
                  date={new Date(post.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  readingTime={readingTime}
                  tags={post.tags}
                  coverImage={post.coverImage}
                  titleHighlights={post.titleHighlights}
                />
              </div>
              {post.tags && post.tags.length > 0 && (
                <div className="flex justify-center mt-3">
                  <Tags tags={post.tags} interactive={false} />
                </div>
              )}
            </header>
            
            <div className="w-full h-px bg-zinc-200 dark:bg-zinc-800 mb-12" />
            
            <MarkdownContent content={post.contentHtml} />

            <PostNavigation
              newerPost={newerPost}
              olderPost={olderPost}
              relatedPosts={relatedPosts}
            />
            
            <Comments slug={post.id} />
          </article>
          
          <div className="mt-16">
            <Footer />
          </div>
          </div>
          <TableOfContents />
        </div>
      </Layout>
    )
  } catch (error) {
    console.error('Error fetching post:', error)
    notFound()
  }
}


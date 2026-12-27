import { Metadata } from 'next'
import { AboutContent } from "@/components/about-content"
import { getAllPosts } from "@/app/lib/posts"
import { getPaginatedNotesAction } from "@/app/actions/notes"
import { getCachedData } from '@/lib/cache'


import { SITE_NAME, SITE_URL } from "@/lib/seo"

export const dynamic = 'force-static'
export const revalidate = false 
const aboutOgImage = `${SITE_URL}/api/og.png?title=${encodeURIComponent("About Vivek Verma")}&excerpt=${encodeURIComponent("Software Engineer, Writer, and Creator of Blogs by Vivek Verma.")}&tags=dev-life&cover=/viveklogo.jpg`

export const metadata: Metadata = {
  title: 'About',
  description: "About Vivek Verma — Software Engineer, Writer, and Creator of Blogs by Vivek Verma.",
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: `About | ${SITE_NAME}`,
    description: "About Vivek Verma — Software Engineer, Writer, and Creator of Blogs by Vivek Verma.",
    images: [{ url: aboutOgImage, width: 1200, height: 630, alt: `About | ${SITE_NAME}` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `About | ${SITE_NAME}`,
    description: "About Vivek Verma — Software Engineer, Writer, and Creator of Blogs by Vivek Verma.",
    images: [aboutOgImage],
  },
} 

async function getStats() {
  return getCachedData('about-stats', async () => {
    const posts = await getAllPosts()
    
    const { total: notesTotal } = await getPaginatedNotesAction(1, 1)
    
    const tags = new Set<string>()
    posts.forEach(post => {
      if (post.tags) {
        post.tags.forEach((tag: string) => tags.add(tag))
      }
    })

    return {
      posts: posts.length,
      notes: notesTotal,
      tags: tags.size
    }
  }, 24 * 60 * 60 * 1000) 
}

export default async function AboutPage() {
  const stats = await getStats()
  return <AboutContent initialStats={stats} />
}


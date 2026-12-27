import { Metadata } from 'next'
import { Suspense } from "react"
import { ArchiveContent } from "@/components/archive-content"
import { getPostsByYearAction, getAllTagsAction } from "@/app/actions/posts"

import { SITE_NAME, SITE_URL } from "@/lib/seo"

const archiveOgImage = `${SITE_URL}/api/og.png?title=${encodeURIComponent("Complete Writing Archive")}&excerpt=${encodeURIComponent("Every article, essay, and engineering deep dive written by Vivek Verma.")}&tags=architecture&cover=/headers/archive-header.webp`

export const metadata: Metadata = {
  title: 'Archive',
  description: 'Complete archive of all blog posts and articles written by Vivek Verma.',
  alternates: {
    canonical: '/archive',
  },
  openGraph: {
    title: `Archive | ${SITE_NAME}`,
    description: 'Complete archive of all blog posts and articles written by Vivek Verma.',
    images: [{ url: archiveOgImage, width: 1200, height: 630, alt: `Archive | ${SITE_NAME}` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Archive | ${SITE_NAME}`,
    description: 'Complete archive of all blog posts and articles written by Vivek Verma.',
    images: [archiveOgImage],
  },
}

export const dynamic = 'force-static'
export const revalidate = false


async function getInitialData() {
  try {
    const [postsByYear, tags] = await Promise.all([
      getPostsByYearAction(null),
      getAllTagsAction()
    ])
    return { postsByYear, tags }
  } catch (error) {
    console.error('Error fetching initial data:', error)
    return { postsByYear: {}, tags: [] }
  }
}

export default async function Archive() {
  const initialData = await getInitialData()
  return (
    <Suspense>
      <ArchiveContent initialData={initialData} />
    </Suspense>
  )
}


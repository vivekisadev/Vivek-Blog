import { Metadata } from 'next'
import { Suspense } from "react"
import { ArchiveContent } from "@/components/archive-content"
import { getPostsByYearAction, getAllTagsAction } from "@/app/actions/posts"

import { SITE_NAME, SITE_URL } from "@/lib/seo"

const archiveOgImage = `${SITE_URL}/og/archive.jpg?v=2`

export const metadata: Metadata = {
  title: 'Archive',
  description: 'Complete archive of all blog posts and articles written by Vivek Verma.',
  alternates: {
    canonical: '/archive',
  },
  openGraph: {
    title: `Archive | ${SITE_NAME}`,
    description: 'Complete archive of all blog posts and articles written by Vivek Verma.',
    images: [{ url: archiveOgImage, secureUrl: archiveOgImage, width: 1800, height: 945, alt: `Archive | ${SITE_NAME}`, type: 'image/jpeg' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@vivekisadev',
    creator: '@vivekisadev',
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


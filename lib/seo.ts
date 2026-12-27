import type { PostMeta } from "@/types/post"

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://blogs.thisisvivek.in"
).replace(/\/$/, "")

export const AUTHOR_NAME = "Vivek Verma"
export const AUTHOR_SHORT_NAME = "Vivek"
export const AUTHOR_EMAIL = "iamvivek1602@gmail.com"
export const SITE_NAME = "Blogs by Vivek Verma"
export const SITE_DESCRIPTION =
  "Personal blog, technical articles, and engineering notes by Vivek Verma. Exploring software engineering, web development, AI, systems, and life."

export const SITE_KEYWORDS = [
  "Vivek Verma",
  "Vivek Verma blog",
  "Vivek Verma developer",
  "Vivek Verma software engineer",
  "Vivek's Blog",
  "thisisvivek",
  "software engineering",
  "web development",
  "Next.js",
  "React",
  "TypeScript",
  "AI",
  "tech blog",
]

export function getPersonJsonLd() {
  return {
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: AUTHOR_NAME,
    alternateName: AUTHOR_SHORT_NAME,
    url: SITE_URL,
    image: `${SITE_URL}/viveklogo.jpg`,
    email: AUTHOR_EMAIL,
    jobTitle: "Software Engineer & Writer",
    sameAs: ["https://github.com/vivekisadev"],
  }
}

export function getWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      getPersonJsonLd(),
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: {
          "@id": `${SITE_URL}/#person`,
        },
        inLanguage: "en-US",
      },
      {
        "@type": "Blog",
        "@id": `${SITE_URL}/#blog`,
        mainEntityOfPage: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        author: {
          "@id": `${SITE_URL}/#person`,
        },
        publisher: {
          "@id": `${SITE_URL}/#person`,
        },
        inLanguage: "en-US",
      },
    ],
  }
}

export function getBlogListJsonLd(posts: PostMeta[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${AUTHOR_NAME} — Blog & Articles`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    author: getPersonJsonLd(),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: posts.slice(0, 20).map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}/posts/${post.slug}`,
        name: post.title,
      })),
    },
  }
}

export function getBlogPostingJsonLd(post: {
  id: string
  title: string
  titleHighlights?: unknown
  coverImage?: string
  date: string
  excerpt?: string
  tags?: string[]
  readingTime?: number
  description?: string
}) {
  const url = `${SITE_URL}/posts/${post.id}`
  const description = post.description || post.excerpt || `${post.title} — Posted by ${AUTHOR_NAME}`
  const ogParams = new URLSearchParams({
    title: post.title,
    date: new Date(post.date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    readingTime: String(post.readingTime || 1),
  })
  if (post.tags && post.tags.length > 0) {
    ogParams.set("tags", post.tags.join(","))
  }
  if (post.coverImage && !post.coverImage.startsWith("data:")) {
    ogParams.set("cover", post.coverImage)
  }
  if (Array.isArray(post.titleHighlights) && post.titleHighlights.length > 0) {
    ogParams.set("highlights", JSON.stringify(post.titleHighlights))
  }
  if (description) {
    ogParams.set("excerpt", description.slice(0, 140))
  }
  ogParams.set("slug", post.id)
  const ogImage = `${SITE_URL}/api/og.png?${ogParams.toString()}`

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    image: ogImage,
    datePublished: new Date(post.date).toISOString(),
    dateModified: new Date(post.date).toISOString(),
    author: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: `${SITE_URL}/about`,
      image: `${SITE_URL}/viveklogo.jpg`,
    },
    publisher: {
      "@type": "Person",
      name: AUTHOR_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/viveklogo.jpg`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    url,
    keywords: [AUTHOR_NAME, ...(post.tags || [])].join(", "),
    inLanguage: "en-US",
  }
}

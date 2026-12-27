import { NextRequest, NextResponse } from "next/server"
import { SITE_URL } from "@/lib/seo"

export async function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") || ""
  const hasSearch = Boolean(req.nextUrl.search)

  // X (Twitterbot) keys its 7-day card cache by <meta property="og:url"> and <link rel="canonical">.
  // When a shared URL carries a cache-busting query param (e.g. ?x=2 or ?v=2), reflect that exact URL
  // in og:url and canonical ONLY for Twitterbot so X fetches the fresh card instead of reusing stale cache,
  // while keeping canonical URLs completely clean for Googlebot and human visitors.
  if (
    hasSearch &&
    /Twitterbot/i.test(ua) &&
    req.headers.get("x-tw-internal") !== "1"
  ) {
    try {
      const internalHeaders = new Headers(req.headers)
      internalHeaders.set("x-tw-internal", "1")

      const upstream = await fetch(req.nextUrl.toString(), {
        headers: internalHeaders,
      })

      const contentType = upstream.headers.get("content-type") || ""
      if (!contentType.includes("text/html")) {
        return NextResponse.next()
      }

      const fullCanonicalWithQuery = `${SITE_URL}${req.nextUrl.pathname}${req.nextUrl.search}`
      const escapedUrl = fullCanonicalWithQuery
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")

      let html = await upstream.text()
      html = html.replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${escapedUrl}"/>`
      )
      html = html.replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="canonical" href="${escapedUrl}"/>`
      )

      const resHeaders = new Headers(upstream.headers)
      resHeaders.delete("content-encoding")
      resHeaders.delete("content-length")
      resHeaders.set("Cache-Control", "no-store")

      return new NextResponse(html, {
        status: upstream.status,
        headers: resHeaders,
      })
    } catch {
      return NextResponse.next()
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!api|og|_next/static|_next/image|favicon.ico|icon|robots.txt|sitemap.xml|rss.xml|posters|headers|images).*)",
  ],
}

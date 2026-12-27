import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "Twitterbot",
          "facebookexternalhit",
          "Facebot",
          "WhatsApp",
          "LinkedInBot",
          "Slackbot",
          "TelegramBot",
          "Discordbot",
        ],
        allow: "/",
      },
      {
        userAgent: "*",
        allow: ["/", "/og/", "/api/og.png", "/api/images/"],
        disallow: ["/admin/", "/api/upload"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

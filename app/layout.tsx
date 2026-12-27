import { Inter, Newsreader, JetBrains_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import GoogleAnalytics from "@/components/GoogleAnalytics"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { BackToTop } from "@/components/back-to-top"
import { NavigationProgress } from "@/components/navigation-progress"
import { Suspense } from "react"
import { MediaPopupProvider } from "@/components/media-popup-provider"
import { PublishingStatusProvider } from "@/components/publishing-status-provider"
import { CommandPalette } from "@/components/command-palette"
import { Header } from "@/components/header"
import {
  AUTHOR_NAME,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  getWebsiteJsonLd,
} from "@/lib/seo"
import "./globals.css"

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial'],
  variable: '--font-sans',
})

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-serif',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-mono',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8F6F1' },
    { media: '(prefers-color-scheme: dark)', color: '#141413' }
  ],
}

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — Engineering & Notes`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: AUTHOR_NAME, url: SITE_URL }],
  creator: AUTHOR_NAME,
  publisher: AUTHOR_NAME,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': `${SITE_URL}/rss.xml`,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    title: `${SITE_NAME} — Engineering & Notes`,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    images: [
      {
        url: `${SITE_URL}/api/og.png?title=${encodeURIComponent("Writing on software, AI & building less.")}&excerpt=${encodeURIComponent("Personal blog, technical articles, and engineering notes by Vivek Verma.")}&tags=ai,engineering`,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Engineering & Notes`,
    description: SITE_DESCRIPTION,
    creator: '@vivekisadev',
    images: [`${SITE_URL}/api/og.png?title=${encodeURIComponent("Writing on software, AI & building less.")}&excerpt=${encodeURIComponent("Personal blog, technical articles, and engineering notes by Vivek Verma.")}&tags=ai,engineering`],
  },
  icons: {
    icon: '/icon',
    apple: '/icon',
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getWebsiteJsonLd()),
          }}
        />
      </head>
      <body className={`${inter.className} bg-[#F8F6F1] dark:bg-[#141413] text-[#18181B] dark:text-[#F4F2ED] antialiased overflow-x-hidden`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <MediaPopupProvider>
            <PublishingStatusProvider>
              <CommandPalette />
              <Header />
              {children}
            </PublishingStatusProvider>
          </MediaPopupProvider>
          {process.env.NEXT_PUBLIC_GA_ID && (
            <GoogleAnalytics GA_MEASUREMENT_ID={process.env.NEXT_PUBLIC_GA_ID} />
          )}
          <Toaster position="top-center" />
          <BackToTop />
        </ThemeProvider>
      </body>
    </html>
  )
}


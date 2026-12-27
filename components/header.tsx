"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { HeaderNav } from "@/components/header-nav"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { ScrollProgress } from "@/components/scroll-progress"
import { AUTHOR_NAME } from "@/lib/seo"

export function Header() {
  const pathname = usePathname()
  const isHome = pathname === "/"
  const showBackButton = !isHome

  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12)
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <>
      <div className="h-[72px] w-full shrink-0" aria-hidden="true" />
      <div
        className={`fixed top-0 left-0 right-0 z-40 w-full transition-all duration-200 border-b ${
          isScrolled
            ? "bg-[#F8F6F1]/90 dark:bg-[#141413]/90 backdrop-blur-md border-[#E5E0D5] dark:border-zinc-800 py-3.5"
            : "bg-[#F8F6F1]/80 dark:bg-[#141413]/80 border-[#E5E0D5]/80 dark:border-zinc-800/80 py-4"
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <header className="flex items-center justify-between gap-4 w-full">
            <div className="flex items-center gap-3 shrink-0">
              {showBackButton && (
                <Link
                  href="/"
                  aria-label="Back to home"
                  className="w-8 h-8 flex items-center justify-center rounded-full border border-[#E2DDD2] dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              )}

              <Link
                href="/"
                aria-label={`${AUTHOR_NAME} — Home`}
                className="flex items-center shrink-0 group"
              >
                <span className="text-xl sm:text-[22px] font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 group-hover:opacity-80 transition-opacity whitespace-nowrap leading-none">
                  Vivek<span className="text-[#FF6B00]">.</span>
                </span>
              </Link>
            </div>

            <HeaderNav />
          </header>
        </div>
        {pathname?.startsWith("/posts/") && <ScrollProgress />}
      </div>
    </>
  )
}

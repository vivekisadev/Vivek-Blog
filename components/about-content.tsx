"use client"

import { useState, useEffect, useRef } from "react"
import { ArrowUpRight, Settings } from "lucide-react"
import { Footer } from "@/components/footer"
import { verifyAdminPassword } from "@/app/actions/auth"
import Link from "next/link"

interface AboutContentProps {
  initialStats: {
    posts: number
    notes: number
    tags: number
  }
}

const use3DEffect = (ref: React.RefObject<HTMLDivElement | null>, intensity: number = 12) => {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = (y - centerY) / intensity
    const rotateY = (centerX - x) / intensity
    ref.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`
  }

  const handleMouseLeave = () => {
    if (ref.current) {
      ref.current.style.transform = "perspective(1000px) rotateX(0) rotateY(0) scale(1)"
    }
  }

  return { onMouseMove: handleMouseMove, onMouseLeave: handleMouseLeave }
}

export function AboutContent({ initialStats }: AboutContentProps) {
  const [copied, setCopied] = useState(false)
  const imageRef = useRef<HTMLDivElement>(null)
  const { onMouseMove, onMouseLeave } = use3DEffect(imageRef, 12)

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("iamvivek1602@gmail.com")
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy email:", err)
    }
  }

  // Admin panel state
  const [showAdminPrompt, setShowAdminPrompt] = useState(false)
  const [adminPassword, setAdminPassword] = useState("")
  const [adminError, setAdminError] = useState("")
  const [adminLoading, setAdminLoading] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem("admin-authenticated") === "true") {
      setIsAdmin(true)
    }
  }, [])

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAdminError("")
    setAdminLoading(true)
    const res = await verifyAdminPassword(adminPassword)
    if (res.success) {
      sessionStorage.setItem("admin-authenticated", "true")
      setIsAdmin(true)
      setShowAdminPrompt(false)
      setAdminPassword("")
    } else {
      setAdminError("Incorrect password")
      setAdminPassword("")
    }
    setAdminLoading(false)
  }

  const socialLinks = [
    { label: "Portfolio", href: "https://thisisvivek.in" },
    { label: "GitHub", href: "https://github.com/vivekisadev" },
    { label: "Instagram", href: "https://www.instagram.com/iamvivek1602/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/vivekverma16/" },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <main>
        {/* Hero */}
        <section className="pb-10 border-b border-[#E5E0D5] dark:border-zinc-800">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <h1 className="font-editorial text-5xl sm:text-6xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100 leading-[1.05]">
                Hi, I&apos;m <em className="italic font-normal">Vivek</em>
                <span className="text-[#DC3B26]">.</span>
              </h1>
              <p className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-400">
                I love to code and write.
              </p>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {socialLinks.slice(0, 3).map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#DC3B26] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                  </a>
                ))}
                <button
                  type="button"
                  onClick={copyEmail}
                  className="relative inline-flex items-center gap-1 hover:text-[#DC3B26] transition-colors"
                >
                  <span>Mail</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                  {copied && (
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11px] rounded whitespace-nowrap">
                      Copied email
                    </span>
                  )}
                </button>
                <a
                  href={socialLinks[3].href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#DC3B26] transition-colors"
                >
                  <span>{socialLinks[3].label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                </a>
              </div>
            </div>

            <div
              ref={imageRef}
              onMouseMove={onMouseMove}
              onMouseLeave={onMouseLeave}
              className="md:col-span-5 flex justify-center transition-transform duration-300 ease-out"
            >
              <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden bg-[#F8F6F1] dark:bg-[#EFECE4] border border-[#E5E0D5] dark:border-zinc-700 shadow-sm">
                <img
                  src="/viveklogo.jpg"
                  alt="Vivek Verma"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Bits of Me */}
        <section className="py-10 border-b border-[#E5E0D5] dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10">
          <div className="md:col-span-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-zinc-900 dark:text-zinc-100">
              Bits of Me
            </h2>
          </div>
          <div className="md:col-span-8 space-y-8">
            <p className="text-[15px] sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Building with code, thinking in verses. I write about what I learn in tech, and sometimes I slip a little poetry into the logic.
            </p>

            <div className="grid grid-cols-3 divide-x divide-[#E5E0D5] dark:divide-zinc-800 text-center">
              <div className="px-2">
                <div className="font-editorial text-3xl sm:text-4xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {initialStats.posts}
                </div>
                <div className="mt-1 font-editorial-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                  Articles
                </div>
              </div>
              <div className="px-2">
                <div className="font-editorial text-3xl sm:text-4xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {initialStats.notes}
                </div>
                <div className="mt-1 font-editorial-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                  Logs
                </div>
              </div>
              <div className="px-2">
                <div className="font-editorial text-3xl sm:text-4xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {initialStats.tags}
                </div>
                <div className="mt-1 font-editorial-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                  Labels
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* This blog */}
        <section className="py-10 border-b border-[#E5E0D5] dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10">
          <div className="md:col-span-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-zinc-900 dark:text-zinc-100">
              This blog
            </h2>
          </div>
          <div className="md:col-span-8">
            <p className="text-[15px] sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              I built this blog with Next.js to document what I learn at work and what I build on my own. I also write about love, life and reading.
            </p>
          </div>
        </section>

        {/* Projects */}
        <section className="py-10 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10">
          <div className="md:col-span-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-zinc-900 dark:text-zinc-100">
              Projects
            </h2>
          </div>
          <div className="md:col-span-8 flex flex-wrap items-center gap-6 text-base font-medium text-zinc-900 dark:text-zinc-100">
            <a
              href="https://github.com/vivekisadev/Vivek-Blog"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border-b border-zinc-900 dark:border-zinc-100 pb-0.5 hover:text-[#DC3B26] hover:border-[#DC3B26] transition-colors"
            >
              <span>Vivek-Blog</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <a
              href="https://github.com/vivekisadev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border-b border-zinc-900 dark:border-zinc-100 pb-0.5 hover:text-[#DC3B26] hover:border-[#DC3B26] transition-colors"
            >
              <span>GitHub Repositories</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        {/* Admin panel - subtle icon at the bottom */}
        <div className="mt-6 mb-8 flex justify-center">
          {!isAdmin && !showAdminPrompt && (
            <button
              onClick={() => setShowAdminPrompt(true)}
              className="p-2 rounded-full text-zinc-300 dark:text-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-500 transition-colors"
              title="Admin"
            >
              <Settings size={16} />
            </button>
          )}

          {!isAdmin && showAdminPrompt && (
            <form onSubmit={handleAdminLogin} className="flex items-center gap-2">
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Password"
                autoFocus
                className="h-8 px-3 rounded-lg border border-[#DED9CD] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400 w-32"
              />
              <button
                type="submit"
                disabled={adminLoading || !adminPassword}
                className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium disabled:opacity-30"
              >
                {adminLoading ? "..." : "Go"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAdminPrompt(false)
                  setAdminError("")
                }}
                className="text-xs text-zinc-400 hover:text-zinc-600"
              >
                Cancel
              </button>
              {adminError && <span className="text-xs text-red-500">{adminError}</span>}
            </form>
          )}

          {isAdmin && (
            <div className="flex gap-3">
              <Link
                href="/create"
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DED9CD] dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors text-sm"
              >
                New Content
              </Link>
              <Link
                href="/books/edit"
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DED9CD] dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors text-sm"
              >
                Book Editor
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

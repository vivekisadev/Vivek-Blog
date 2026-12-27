"use client"

import Link from "next/link"
import { Moon, Sun, Search, X } from "lucide-react"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState, useCallback } from "react"

const ThemeToggleButton = ({ showLabel = false }: { showLabel?: boolean }) => {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark")
  }, [theme, setTheme])

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
      aria-label="Switch theme"
    >
      {!mounted ? (
        <span className="h-4 w-4" />
      ) : theme === "dark" ? (
        <Sun className="h-4 w-4" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
      {showLabel && (
        <span className="text-sm">
          {mounted && theme === "dark" ? "Light mode" : "Dark mode"}
        </span>
      )}
    </button>
  )
}

export function HeaderNav() {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" || pathname?.startsWith("/posts/") : pathname === path

  const linkClasses = (path: string) => {
    const active = isActive(path)
    return `inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[13px] transition-colors ${
      active
        ? "font-semibold text-zinc-900 dark:text-zinc-100"
        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
    }`
  }

  const openCommandPalette = () => {
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      bubbles: true,
    })
    document.dispatchEvent(event)
  }

  const navItems = [
    { href: "/", label: "Writing" },
    { href: "/notes", label: "My Logs" },
    { href: "/archive", label: "Archive" },
    { href: "/books", label: "Library" },
    { href: "/changelog", label: "Changelog" },
    { href: "/about", label: "About" },
  ]

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:flex items-center gap-6 whitespace-nowrap">
        {navItems.map((item) => {
          const active = isActive(item.href)
          return (
            <Link key={item.href} href={item.href} className={linkClasses(item.href)}>
              {active && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#DC3B26] shrink-0"
                />
              )}
              <span>{item.label}</span>
            </Link>
          )
        })}

        <span className="h-4 w-px bg-[#DED9CD] dark:bg-zinc-700" aria-hidden="true" />

        <button
          type="button"
          onClick={openCommandPalette}
          aria-label="Search site"
          title="Search (Ctrl+K)"
          className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors shrink-0"
        >
          <Search className="w-4 h-4" />
        </button>

        <ThemeToggleButton />
      </nav>

      {/* Mobile Navigation Controls (Search + Minimalist 2-line Menu) */}
      <div className="flex md:hidden items-center gap-4">
        <button
          type="button"
          onClick={openCommandPalette}
          aria-label="Search site"
          className="text-zinc-800 dark:text-zinc-200 hover:opacity-70 transition-opacity p-1"
        >
          <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          className="text-zinc-800 dark:text-zinc-200 hover:opacity-70 transition-opacity p-1"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <svg
              width="20"
              height="14"
              viewBox="0 0 20 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <line x1="1" y1="3" x2="19" y2="3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              <line x1="1" y1="11" x2="19" y2="11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[65px] z-50 bg-[#F8F6F1]/98 dark:bg-[#141413]/98 backdrop-blur-md border-b border-[#E5E0D5] dark:border-zinc-800 px-5 py-5 shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col space-y-3.5">
            {navItems.map((item) => {
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 py-1 text-base ${
                    active
                      ? "font-semibold text-zinc-900 dark:text-zinc-100"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#DC3B26] shrink-0"
                    />
                  )}
                  <span>{item.label}</span>
                </Link>
              )
            })}
            <div className="pt-3 border-t border-[#E5E0D5] dark:border-zinc-800">
              <ThemeToggleButton showLabel />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

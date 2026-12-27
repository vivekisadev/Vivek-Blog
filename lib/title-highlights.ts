import { createElement, Fragment, type ReactNode } from "react"

export interface TitleHighlight {
  start: number
  end: number
  color: string
}

export const HIGHLIGHT_COLORS = [
  { name: "Vermilion", value: "#DC3B26" },
  { name: "Amber", value: "#D97706" },
  { name: "Indigo", value: "#4F46E5" },
  { name: "Emerald", value: "#059669" },
] as const

export function parseTitleHighlights(raw: unknown): TitleHighlight[] {
  if (!raw) return []
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is TitleHighlight =>
          item &&
          typeof item.start === "number" &&
          typeof item.end === "number" &&
          typeof item.color === "string" &&
          item.end > item.start
      )
      .slice(0, 3)
  } catch {
    return []
  }
}

export function renderHighlightedTitle(
  title: string,
  highlights?: TitleHighlight[],
  fallbackItalicLastWord: boolean = false
): ReactNode {
  const valid = (highlights || [])
    .filter((h) => h.end > h.start && h.start >= 0 && h.start < title.length)
    .map((h) => ({
      ...h,
      start: Math.max(0, Math.min(title.length, h.start)),
      end: Math.max(0, Math.min(title.length, h.end)),
    }))
    .sort((a, b) => a.start - b.start)

  if (valid.length === 0) {
    if (!fallbackItalicLastWord) return title
    const words = title.trim().split(/\s+/)
    if (words.length <= 1) return title
    const lastWord = words.pop()
    return createElement(
      Fragment,
      null,
      words.join(" "),
      " ",
      createElement(
        "em",
        { className: "italic font-normal text-[#DC3B26] dark:text-[#E85D48]" },
        lastWord
      )
    )
  }

  const nodes: ReactNode[] = []
  let cursor = 0

  valid.forEach((h, idx) => {
    const start = Math.max(cursor, h.start)
    if (start > cursor) {
      nodes.push(title.slice(cursor, start))
    }
    if (h.end > start) {
      nodes.push(
        createElement(
          "em",
          {
            key: `hl-${idx}-${start}-${h.end}`,
            className: "italic font-normal",
            style: { color: h.color },
          },
          title.slice(start, h.end)
        )
      )
      cursor = h.end
    }
  })

  if (cursor < title.length) {
    nodes.push(title.slice(cursor))
  }

  return createElement(Fragment, null, ...nodes)
}

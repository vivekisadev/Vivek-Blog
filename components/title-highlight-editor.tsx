"use client"

import { useRef, useState } from "react"
import { Plus, Trash2, Sparkles } from "lucide-react"
import {
  HIGHLIGHT_COLORS,
  renderHighlightedTitle,
  type TitleHighlight,
} from "@/lib/title-highlights"

interface TitleHighlightEditorProps {
  title: string
  highlights: TitleHighlight[]
  onChange: (highlights: TitleHighlight[]) => void
}

type DragMode = "move" | "resize-left" | "resize-right"

export function TitleHighlightEditor({
  title,
  highlights,
  onChange,
}: TitleHighlightEditorProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeDrag, setActiveDrag] = useState<{
    index: number
    mode: DragMode
    startX: number
    origStart: number
    origEnd: number
  } | null>(null)

  const len = title.length

  const addHighlight = () => {
    if (!len || highlights.length >= 3) return
    const nextColor =
      HIGHLIGHT_COLORS[highlights.length % HIGHLIGHT_COLORS.length].value
    // Default to last word or a clean 25% slice
    const lastSpace = title.trimEnd().lastIndexOf(" ")
    const defaultStart =
      highlights.length === 0 && lastSpace > 0 ? lastSpace + 1 : 0
    const defaultEnd =
      highlights.length === 0 && lastSpace > 0
        ? title.length
        : Math.min(len, Math.max(1, Math.ceil(len * 0.25)))

    onChange([
      ...highlights,
      { start: defaultStart, end: defaultEnd, color: nextColor },
    ])
  }

  const removeHighlight = (index: number) => {
    onChange(highlights.filter((_, i) => i !== index))
  }

  const updateColor = (index: number, color: string) => {
    onChange(highlights.map((h, i) => (i === index ? { ...h, color } : h)))
  }

  const handlePointerDown = (
    e: React.PointerEvent,
    index: number,
    mode: DragMode
  ) => {
    e.preventDefault()
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const h = highlights[index]
    setActiveDrag({
      index,
      mode,
      startX: e.clientX,
      origStart: h.start,
      origEnd: h.end,
    })
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDrag || !trackRef.current || len === 0) return
    const rect = trackRef.current.getBoundingClientRect()
    if (!rect.width) return

    const dx = e.clientX - activeDrag.startX
    const deltaChars = Math.round((dx / rect.width) * len)

    const { index, mode, origStart, origEnd } = activeDrag
    const span = origEnd - origStart
    let newStart = origStart
    let newEnd = origEnd

    if (mode === "move") {
      newStart = Math.max(0, Math.min(len - span, origStart + deltaChars))
      newEnd = newStart + span
    } else if (mode === "resize-left") {
      newStart = Math.max(0, Math.min(origEnd - 1, origStart + deltaChars))
    } else if (mode === "resize-right") {
      newEnd = Math.min(len, Math.max(origStart + 1, origEnd + deltaChars))
    }

    if (newStart !== highlights[index].start || newEnd !== highlights[index].end) {
      onChange(
        highlights.map((h, i) =>
          i === index ? { ...h, start: newStart, end: newEnd } : h
        )
      )
    }
  }

  const handlePointerUp = () => {
    setActiveDrag(null)
  }

  if (!title.trim()) return null

  return (
    <div className="mt-2.5 p-3.5 rounded-xl border border-[#E5E0D5] dark:border-zinc-800 bg-[#F8F6F1]/70 dark:bg-zinc-900/60 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <Sparkles className="w-3.5 h-3.5 text-[#DC3B26]" />
          Title Highlights ({highlights.length}/3) — slide or drag edges to resize
        </span>

        {highlights.length < 3 && (
          <button
            type="button"
            onClick={addHighlight}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-85 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Highlight
          </button>
        )}
      </div>

      {/* Interactive Sliding & Resizable Track */}
      {highlights.length > 0 && (
        <div className="overflow-x-auto pb-1">
          <div
            ref={trackRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative inline-block min-w-full select-none rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2.5"
          >
            {/* Monospace character strip so character offsets align 1:1 with percentages */}
            <div
              className="relative font-mono text-sm leading-6 whitespace-pre text-zinc-800 dark:text-zinc-200"
              style={{ width: `${len}ch` }}
            >
              {title}

              {/* Sliding & Resizable Boxes */}
              {highlights.map((h, idx) => {
                const leftPct = (h.start / len) * 100
                const widthPct = ((h.end - h.start) / len) * 100
                return (
                  <div
                    key={idx}
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      borderColor: h.color,
                      backgroundColor: `${h.color}22`,
                    }}
                    className="absolute inset-y-0 rounded border-2 flex items-center justify-between touch-none"
                  >
                    {/* Left Resize Handle */}
                    <div
                      onPointerDown={(e) => handlePointerDown(e, idx, "resize-left")}
                      title="Drag left edge to resize"
                      style={{ backgroundColor: h.color }}
                      className="w-1.5 h-full cursor-ew-resize opacity-85 hover:opacity-100 rounded-l-[1px]"
                    />
                    {/* Center Slide Handle */}
                    <div
                      onPointerDown={(e) => handlePointerDown(e, idx, "move")}
                      title="Drag to slide highlight"
                      className="flex-1 h-full cursor-grab active:cursor-grabbing"
                    />
                    {/* Right Resize Handle */}
                    <div
                      onPointerDown={(e) => handlePointerDown(e, idx, "resize-right")}
                      title="Drag right edge to resize"
                      style={{ backgroundColor: h.color }}
                      className="w-1.5 h-full cursor-ew-resize opacity-85 hover:opacity-100 rounded-r-[1px]"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Color Pickers & Active Highlight Chips */}
      {highlights.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {highlights.map((h, idx) => (
            <div
              key={idx}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
            >
              <span className="font-medium text-zinc-700 dark:text-zinc-200 max-w-[110px] truncate">
                &ldquo;{title.slice(h.start, h.end)}&rdquo;
              </span>
              <div className="flex items-center gap-1">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => updateColor(idx, c.value)}
                    aria-label={`Set highlight ${idx + 1} to ${c.name}`}
                    style={{ backgroundColor: c.value }}
                    className={`w-3.5 h-3.5 rounded-full transition-transform ${
                      h.color === c.value
                        ? "ring-2 ring-offset-1 ring-zinc-900 dark:ring-zinc-100 scale-110"
                        : "opacity-60 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => removeHighlight(idx)}
                aria-label="Remove highlight"
                className="text-zinc-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Live Editorial Preview */}
      {highlights.length > 0 && (
        <div className="pt-2 border-t border-[#E5E0D5] dark:border-zinc-800">
          <span className="block font-editorial-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400 mb-1">
            Live Title Preview
          </span>
          <div className="font-editorial text-xl sm:text-2xl font-medium text-zinc-900 dark:text-zinc-100">
            {renderHighlightedTitle(title, highlights)}
          </div>
        </div>
      )}
    </div>
  )
}

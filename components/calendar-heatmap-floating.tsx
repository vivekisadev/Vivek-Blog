"use client"

import { useState } from "react"
import { CalendarHeatmap } from "@/components/calendar-heatmap"
import { Calendar as CalendarIcon, EyeOff } from "lucide-react"

type Props = {
  posts: { date: string }[]
  notes?: { date: string }[]
}

export function CalendarHeatmapFloating({ posts, notes }: Props) {
  const [showCalendar, setShowCalendar] = useState(false)

  return (
    <div className="relative select-none">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowCalendar((v) => !v)}
          aria-label={showCalendar ? "Hide activity calendar" : "Show activity calendar"}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 dark:bg-zinc-900/70 border border-[#E5E0D5] dark:border-zinc-800 text-xs font-editorial-mono text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 transition-colors"
        >
          {showCalendar ? <EyeOff className="w-3.5 h-3.5" /> : <CalendarIcon className="w-3.5 h-3.5" />}
          <span>{showCalendar ? "Hide writing activity" : "Writing activity"}</span>
        </button>
      </div>

      {showCalendar && (
        <div className="mt-3 rounded-2xl bg-white/70 dark:bg-zinc-900/60 border border-[#E5E0D5] dark:border-zinc-800 p-4 overflow-x-auto">
          <CalendarHeatmap posts={posts} notes={notes} />
        </div>
      )}
    </div>
  )
}

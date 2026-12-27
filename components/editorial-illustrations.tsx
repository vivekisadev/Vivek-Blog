"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

export function AboutHeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-auto", className)}
      aria-hidden="true"
    >
      {/* Vermilion Sun */}
      <circle cx="205" cy="68" r="46" fill="#DC3B26" />
      {/* Clouds */}
      <path
        d="M52 52h46M62 60h56M46 68h36M245 78h48M256 86h36M238 94h44"
        stroke="#18181B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      {/* Ground hatching */}
      <path
        d="M36 208h248M56 216h208M84 223h152"
        stroke="#18181B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      {/* Boy silhouette & sweater */}
      <path
        d="M84 205c0-34 18-58 46-58s46 24 46 58H84Z"
        fill="#EFECE4"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Boy Head & Hair */}
      <circle cx="132" cy="86" r="32" fill="#F8F6F1" stroke="#18181B" strokeWidth="1.8" />
      <path
        d="M100 84c0-24 16-40 36-40 20 0 34 14 34 36-6-10-16-14-26-14-14 0-28 8-44 18Z"
        fill="#18181B"
      />
      {/* Glasses */}
      <rect x="116" y="80" width="16" height="12" rx="3" stroke="#18181B" strokeWidth="1.8" fill="#F8F6F1" />
      <rect x="137" y="77" width="16" height="12" rx="3" stroke="#18181B" strokeWidth="1.8" fill="#F8F6F1" />
      <line x1="132" y1="84" x2="137" y2="83" stroke="#18181B" strokeWidth="1.6" />
      {/* Smile */}
      <path d="M128 100c5 4 12 3 16-2" stroke="#18181B" strokeWidth="1.6" strokeLinecap="round" />
      {/* Cat */}
      <path
        d="M168 188c18 14 48 12 58-14 8-22-2-48-16-58l6-18-16 8c-10-4-20-2-28 6l-10-10 2 18c-10 14-10 48 4 68Z"
        fill="#DFDBD0"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cat Stripes & Happy Eyes */}
      <path
        d="M178 122c3-2 6-2 9 0M196 120c3-2 6-2 9 0M184 152h22M186 164h24M188 176h20"
        stroke="#18181B"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Hugging Arm */}
      <path
        d="M114 146c22 4 48 12 68 8 10-2 16 10 6 16-18 10-52 6-76-4"
        fill="#EFECE4"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function LogsHeroIllustration({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false)

  if (!failed) {
    return (
      <img
        src="/headers/logs-header.jpg"
        alt="My Logs — Notes from the workbench"
        onError={() => setFailed(true)}
        className={cn("w-full h-auto object-contain mix-blend-multiply rounded-xl", className)}
      />
    )
  }

  return (
    <svg
      viewBox="0 0 360 175"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-auto", className)}
      aria-hidden="true"
    >
      {/* Open Notebook Cover */}
      <path
        d="M28 144L64 24h106l12 10 12-10h106l24 120H28Z"
        fill="#DFDBD0"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Left Page */}
      <path
        d="M42 136L74 16c34-6 74-4 106 14v112c-34-14-88-14-138-6Z"
        fill="#F8F6F1"
        stroke="#18181B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Right Page */}
      <path
        d="M312 136L282 16c-34-6-72-4-102 14v112c34-14 84-14 132-6Z"
        fill="#F8F6F1"
        stroke="#18181B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Left Page Checklist */}
      <rect x="82" y="42" width="11" height="11" stroke="#18181B" strokeWidth="1.3" />
      <path d="M84 48l3 3 5-6" stroke="#18181B" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="78" y="64" width="11" height="11" stroke="#18181B" strokeWidth="1.3" />
      <rect x="74" y="86" width="11" height="11" stroke="#18181B" strokeWidth="1.3" />
      <path
        d="M102 46h54M98 68h58M94 90h56M90 106h48"
        stroke="#18181B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      {/* Right Page Array Diagram [0 | 1 | 2] */}
      <rect x="202" y="46" width="66" height="22" stroke="#18181B" strokeWidth="1.3" />
      <line x1="224" y1="46" x2="224" y2="68" stroke="#18181B" strokeWidth="1.2" />
      <line x1="246" y1="46" x2="246" y2="68" stroke="#18181B" strokeWidth="1.2" />
      <path
        d="M210 76c6 8 18 8 24 0M238 76c6 8 18 8 24 0"
        stroke="#18181B"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M202 96h68M204 108h54"
        stroke="#18181B"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      {/* Vermilion Bookmark Ribbon */}
      <path
        d="M174 30h12l-16 128-14 6 18-134Z"
        fill="#DC3B26"
        stroke="#18181B"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Fountain Pen */}
      <path
        d="M214 162l22-10 108-12 6 10-108 14-28-2Z"
        fill="#EFECE4"
        stroke="#18181B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M214 162l14-3" stroke="#18181B" strokeWidth="1.6" />
    </svg>
  )
}

export function ArchiveHeroIllustration({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false)

  if (!failed) {
    return (
      <img
        src="/headers/archive-header.webp"
        alt="Archive — All my writing, by year"
        onError={() => setFailed(true)}
        className={cn("w-full h-auto object-contain mix-blend-multiply rounded-xl", className)}
      />
    )
  }

  return (
    <svg
      viewBox="0 0 360 185"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-auto", className)}
      aria-hidden="true"
    >
      {/* Cabinet Top & Body */}
      <path
        d="M68 24L118 8h212l-36 16H68Z"
        fill="#DFDBD0"
        stroke="#18181B"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <rect
        x="68"
        y="24"
        width="226"
        height="130"
        fill="#EFECE4"
        stroke="#18181B"
        strokeWidth="1.7"
      />
      <path
        d="M294 24l36-16v126l-36 20V24Z"
        fill="#D3CEC0"
        stroke="#18181B"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Drawer Grid */}
      {[0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) => {
          if (col === 1 && row === 1) return null
          if (col === 1 && row === 2) return null
          const x = 76 + col * 54
          const y = 32 + row * 39
          return (
            <g key={`${col}-${row}`}>
              <rect
                x={x}
                y={y}
                width="48"
                height="33"
                fill="#F8F6F1"
                stroke="#18181B"
                strokeWidth="1.3"
              />
              <rect x={x + 14} y={y + 6} width="20" height="9" stroke="#18181B" strokeWidth="1" />
              <circle cx={x + 24} cy={y + 23} r="3.5" fill="#DFDBD0" stroke="#18181B" strokeWidth="1.1" />
            </g>
          )
        })
      )}
      {/* Open Pulled-Out Drawer */}
      <path
        d="M130 71l-36 32v34h64l24-30V71h-52Z"
        fill="#EFECE4"
        stroke="#18181B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Index Cards inside Open Drawer */}
      <path
        d="M118 96l26-22h36l-24 22h-38Z"
        fill="#F8F6F1"
        stroke="#18181B"
        strokeWidth="1.2"
      />
      {/* Vermilion Index Card Tab */}
      <path
        d="M126 88l16-14h24l-14 14h-26Z"
        fill="#DC3B26"
        stroke="#18181B"
        strokeWidth="1.1"
      />
      {/* Front Face of Open Drawer */}
      <rect
        x="94"
        y="103"
        width="64"
        height="36"
        fill="#F8F6F1"
        stroke="#18181B"
        strokeWidth="1.6"
      />
      <rect x="114" y="109" width="24" height="10" stroke="#18181B" strokeWidth="1.1" />
      <circle cx="126" cy="128" r="4.5" fill="#DFDBD0" stroke="#18181B" strokeWidth="1.3" />
    </svg>
  )
}

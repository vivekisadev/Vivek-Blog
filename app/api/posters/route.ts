import { NextResponse } from "next/server"
import fs from "fs"
import path from "path"

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|svg)$/i

function walkImages(dir: string, publicRoot: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "__MACOSX") continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkImages(full, publicRoot, out)
    } else if (IMAGE_EXT.test(entry.name)) {
      const rel = path.relative(publicRoot, full).split(path.sep).join("/")
      out.push("/" + rel.split("/").map(encodeURIComponent).join("/"))
    }
  }
  return out
}

export async function GET() {
  try {
    const publicRoot = path.join(process.cwd(), "public")
    const postersDir = path.join(publicRoot, "posters")
    const posters = walkImages(postersDir, publicRoot).sort()
    return NextResponse.json(
      { posters },
      {
        headers: {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
        },
      }
    )
  } catch {
    return NextResponse.json({ posters: [] })
  }
}

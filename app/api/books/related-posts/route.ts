import { NextResponse } from "next/server"
import { getAllPostsMeta } from "@/lib/cache"

export async function GET() {
  try {
    const posts = await getAllPostsMeta()
    const simplified = posts.slice(0, 30).map((p) => ({
      slug: p.slug,
      title: p.title,
      tags: p.tags || [],
    }))
    return NextResponse.json({ posts: simplified })
  } catch {
    return NextResponse.json({ posts: [] })
  }
}

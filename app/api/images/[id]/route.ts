import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const record = await prisma.simulation.findUnique({
      where: { id: resolvedParams.id },
    })

    if (!record) {
      return new NextResponse('Image not found', { status: 404 })
    }

    const match = record.content.match(/^data:([^;]+);base64,(.+)$/)
    if (!match) {
      return new NextResponse('Invalid image data', { status: 400 })
    }

    const contentType = match[1]
    const buffer = Buffer.from(match[2], 'base64')

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('Error fetching image:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}

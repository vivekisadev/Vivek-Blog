"use server"

import fs from 'fs/promises'
import path from 'path'
import prisma from '@/lib/prisma'

async function saveImageToDb(file: File, buffer: Buffer) {
  const mimeType = file.type || 'image/jpeg'
  const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`

  try {
    const record = await prisma.simulation.create({
      data: {
        name: `img:${file.name}`,
        content: dataUrl,
      },
    })
    return {
      success: true,
      url: `/api/images/${record.id}`,
      message: 'Image uploaded successfully',
    }
  } catch {
    // Final fallback if DB is unavailable: return inline data URL for reasonably sized images
    if (buffer.byteLength <= 1_500_000) {
      return {
        success: true,
        url: dataUrl,
        message: 'Image uploaded (inline fallback)',
      }
    }
    return {
      success: false,
      message: 'Unable to store image: read-only filesystem and database unavailable.',
    }
  }
}

export async function uploadImage(formData: FormData) {
  const file = formData.get('image') as File
  if (!file) {
    return { success: false, message: 'No file provided' }
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  // On Vercel, filesystem is read-only — save directly to DB
  if (process.env.VERCEL === '1') {
    return await saveImageToDb(file, buffer)
  }

  // Try saving to local public/images first
  try {
    const imagesDir = path.join(process.cwd(), 'public', 'images')
    try {
      await fs.access(imagesDir)
    } catch {
      await fs.mkdir(imagesDir, { recursive: true })
    }

    const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = path.join(imagesDir, filename)

    await fs.writeFile(filePath, buffer)
    return {
      success: true,
      url: `/images/${filename}`,
      message: 'Image uploaded successfully',
    }
  } catch (err: any) {
    if (err?.code === 'EROFS' || err?.code === 'EACCES' || /read-only/i.test(err?.message || '')) {
      return await saveImageToDb(file, buffer)
    }
    return { success: false, message: 'Failed to save image: ' + err.message }
  }
}

export async function uploadSimulationToDb(formData: FormData) {
  const file = formData.get('file') as File
  if (!file) {
    return { success: false, message: 'No file provided' }
  }

  const bytes = await file.arrayBuffer()
  const content = new TextDecoder().decode(bytes)

  try {
    const simulation = await prisma.simulation.create({
      data: {
        name: file.name,
        content: content,
      },
    })
    return {
      success: true,
      id: simulation.id,
      message: 'Simulation uploaded to DB successfully',
    }
  } catch (err: any) {
    return { success: false, message: 'Failed to save simulation to DB: ' + err.message }
  }
}

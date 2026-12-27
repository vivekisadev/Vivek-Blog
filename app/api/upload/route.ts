import { NextResponse } from 'next/server'
import { uploadImage } from '@/app/actions/upload'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const result = await uploadImage(formData)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Upload failed' },
      { status: 500 }
    )
  }
}

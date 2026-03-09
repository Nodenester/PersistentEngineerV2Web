import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BUILT_IN_IMAGES } from '@/lib/agent-images'

export async function GET() {
  try {
    // Merge built-in images with any custom ones from DB
    const customImages = await prisma.agentImage.findMany({
      where: { isBuiltIn: false },
      orderBy: { createdAt: 'desc' },
    })

    const allImages = [
      ...BUILT_IN_IMAGES.map((img) => ({
        ...img,
        id: `builtin-${img.tag}`,
        isBuiltIn: true,
        createdAt: null,
      })),
      ...customImages.map((img) => ({
        id: img.id,
        name: img.name,
        description: img.description,
        tag: img.tag,
        features: img.features,
        size: img.size,
        isBuiltIn: false,
        isDefault: img.isDefault,
        createdAt: img.createdAt,
      })),
    ]

    return NextResponse.json(allImages)
  } catch (err) {
    console.error('[API] GET /agent-images error:', err)
    return NextResponse.json(
      { error: 'Failed to list images' },
      { status: 500 }
    )
  }
}

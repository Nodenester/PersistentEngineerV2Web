import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const { searchParams } = request.nextUrl
    const cursor = searchParams.get('cursor')
    const limit = Math.min(Number(searchParams.get('limit') || '50'), 100)

    const where: { triggerId: string; createdAt?: { lt: Date } } = { triggerId: id }
    if (cursor) {
      where.createdAt = { lt: new Date(cursor) }
    }

    const logs = await prisma.triggerLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    })

    let nextCursor: string | null = null
    if (logs.length > limit) {
      const last = logs.pop()!
      nextCursor = last.createdAt.toISOString()
    }

    return NextResponse.json({ logs, nextCursor })
  } catch (err) {
    console.error('[API] GET /triggers/[id]/logs error:', err)
    return NextResponse.json({ error: 'Failed to get trigger logs' }, { status: 500 })
  }
}

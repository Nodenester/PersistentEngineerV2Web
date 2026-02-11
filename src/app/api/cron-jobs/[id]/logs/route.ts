import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const { searchParams } = request.nextUrl
    const cursor = searchParams.get('cursor')
    const limit = Math.min(Number(searchParams.get('limit') || '50'), 100)

    const where: { cronJobId: string; startedAt?: { lt: Date } } = { cronJobId: id }
    if (cursor) {
      where.startedAt = { lt: new Date(cursor) }
    }

    const logs = await prisma.cronJobLog.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: limit + 1,
    })

    let nextCursor: string | null = null
    if (logs.length > limit) {
      const last = logs.pop()!
      nextCursor = last.startedAt.toISOString()
    }

    return NextResponse.json({ logs, nextCursor })
  } catch (err) {
    console.error('[API] GET /cron-jobs/[id]/logs error:', err)
    return NextResponse.json({ error: 'Failed to get logs' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const { searchParams } = request.nextUrl
    const cursor = searchParams.get('cursor') || undefined
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)

    const webhook = await prisma.gitHubWebhook.findUnique({ where: { id } })
    if (!webhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    const where: { webhookId: string; createdAt?: { lt: Date } } = { webhookId: id }
    if (cursor) {
      where.createdAt = { lt: new Date(cursor) }
    }

    const logs = await prisma.webhookLog.findMany({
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
    console.error('[API] GET /webhooks/[id]/logs error:', err)
    return NextResponse.json({ error: 'Failed to get logs' }, { status: 500 })
  }
}

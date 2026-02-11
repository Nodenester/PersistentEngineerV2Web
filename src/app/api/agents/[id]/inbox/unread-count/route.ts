import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUnreadCount } from '@/lib/agent-network/message-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await prisma.agent.findUnique({ where: { id } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const count = await getUnreadCount(id)
    return NextResponse.json({ count })
  } catch (err) {
    console.error('[API] GET /agents/[id]/inbox/unread-count error:', err)
    return NextResponse.json({ error: 'Failed to get unread count' }, { status: 500 })
  }
}

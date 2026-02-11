import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publishCommand } from '@/lib/redis'

type RouteParams = { params: Promise<{ id: string; sid: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id, sid } = await params

    const session = await prisma.session.findFirst({
      where: { id: sid, agentId: id },
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    if (session.state === 'STOPPED') {
      return NextResponse.json({ error: 'Cannot activate a stopped session' }, { status: 400 })
    }

    // Update lastActiveAt
    await prisma.session.update({
      where: { id: sid },
      data: { lastActiveAt: new Date() },
    })

    // Send switch_session command to daemon via Redis
    await publishCommand(id, {
      type: 'switch_session',
      parameters: { sessionId: sid },
    })

    return NextResponse.json({ success: true, sessionId: sid })
  } catch (err) {
    console.error('[API] POST /agents/[id]/sessions/[sid]/activate error:', err)
    return NextResponse.json({ error: 'Failed to activate session' }, { status: 500 })
  }
}

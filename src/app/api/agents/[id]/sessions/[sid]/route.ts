import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string; sid: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id, sid } = await params

    const session = await prisma.session.findFirst({
      where: { id: sid, agentId: id },
      include: {
        messages: {
          orderBy: { timestamp: 'desc' },
          take: 50,
        },
      },
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...session,
      messages: session.messages.reverse(),
    })
  } catch (err) {
    console.error('[API] GET /agents/[id]/sessions/[sid] error:', err)
    return NextResponse.json({ error: 'Failed to get session' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id, sid } = await params

    const session = await prisma.session.findFirst({
      where: { id: sid, agentId: id },
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    await prisma.session.update({
      where: { id: sid },
      data: {
        state: 'STOPPED',
        endedAt: new Date(),
      },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /agents/[id]/sessions/[sid] error:', err)
    return NextResponse.json({ error: 'Failed to close session' }, { status: 500 })
  }
}

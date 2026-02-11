import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getInbox, sendMessage } from '@/lib/agent-network/message-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const { searchParams } = request.nextUrl
    const cursor = searchParams.get('cursor') || undefined
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100)
    const unreadOnly = searchParams.get('unreadOnly') === 'true'

    const agent = await prisma.agent.findUnique({ where: { id } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const result = await getInbox(id, { limit, cursor, unreadOnly })
    return NextResponse.json(result)
  } catch (err) {
    console.error('[API] GET /agents/[id]/inbox error:', err)
    return NextResponse.json({ error: 'Failed to get inbox' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { toAgentId, content } = body

    if (!toAgentId || !content) {
      return NextResponse.json(
        { error: 'toAgentId and content are required' },
        { status: 400 }
      )
    }

    const [fromAgent, toAgent] = await Promise.all([
      prisma.agent.findUnique({ where: { id } }),
      prisma.agent.findUnique({ where: { id: toAgentId } }),
    ])

    if (!fromAgent) {
      return NextResponse.json({ error: 'Sending agent not found' }, { status: 404 })
    }
    if (!toAgent) {
      return NextResponse.json({ error: 'Receiving agent not found' }, { status: 404 })
    }

    const message = await sendMessage(id, toAgentId, content)
    return NextResponse.json(message, { status: 201 })
  } catch (err) {
    console.error('[API] POST /agents/[id]/inbox error:', err)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}

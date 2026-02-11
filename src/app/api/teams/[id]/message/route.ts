import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendTeamMessage } from '@/lib/agent-network/message-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { fromAgentId, content } = body

    if (!fromAgentId || !content) {
      return NextResponse.json(
        { error: 'fromAgentId and content are required' },
        { status: 400 }
      )
    }

    const [team, fromAgent] = await Promise.all([
      prisma.team.findUnique({ where: { id } }),
      prisma.agent.findUnique({ where: { id: fromAgentId } }),
    ])

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }
    if (!fromAgent) {
      return NextResponse.json({ error: 'Sending agent not found' }, { status: 404 })
    }

    const message = await sendTeamMessage(fromAgentId, id, content)
    return NextResponse.json(message, { status: 201 })
  } catch (err) {
    console.error('[API] POST /teams/[id]/message error:', err)
    return NextResponse.json({ error: 'Failed to send team message' }, { status: 500 })
  }
}

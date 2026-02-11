import { NextRequest, NextResponse } from 'next/server'
import { getAgent } from '@/lib/agents/agent-service'
import { getContainerStatsForAgent } from '@/lib/agents/container-agent'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    if (!agent.containerId) {
      return NextResponse.json(
        { error: 'Agent has no container' },
        { status: 400 }
      )
    }

    const stats = await getContainerStatsForAgent(agent.containerId)
    if (!stats) {
      return NextResponse.json(
        { error: 'Failed to get container stats' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      agentId: id,
      containerId: agent.containerId,
      ...stats,
    })
  } catch (err) {
    console.error('[API] GET /agents/[id]/stats error:', err)
    return NextResponse.json(
      { error: 'Failed to get stats' },
      { status: 500 }
    )
  }
}

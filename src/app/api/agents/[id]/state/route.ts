import { NextRequest, NextResponse } from 'next/server'
import { getAgentState, getAgent } from '@/lib/agents/agent-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const state = await getAgentState(id)

    return NextResponse.json({
      agentId: id,
      dbState: agent.state,
      redisState: state,
    })
  } catch (err) {
    console.error('[API] GET /agents/[id]/state error:', err)
    return NextResponse.json(
      { error: 'Failed to get agent state' },
      { status: 500 }
    )
  }
}

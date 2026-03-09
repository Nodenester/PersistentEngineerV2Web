import { NextRequest, NextResponse } from 'next/server'
import { createAgent, listAgents } from '@/lib/agents/agent-service'
import type { AgentMode } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const mode = searchParams.get('mode') as AgentMode | null
    const state = searchParams.get('state')

    const filters: { mode?: AgentMode; state?: string } = {}
    if (mode) filters.mode = mode
    if (state) filters.state = state

    const agents = await listAgents(filters)
    return NextResponse.json(agents)
  } catch (err) {
    console.error('[API] GET /agents error:', err)
    return NextResponse.json(
      { error: 'Failed to list agents' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, mode, apiKey, authMode, systemPrompt, serverId, workspaceId, imageTag } = body

    if (!name || !mode) {
      return NextResponse.json(
        { error: 'name and mode are required' },
        { status: 400 }
      )
    }

    if (!['CONTAINER', 'LOCAL', 'REMOTE'].includes(mode)) {
      return NextResponse.json(
        { error: 'mode must be CONTAINER, LOCAL, or REMOTE' },
        { status: 400 }
      )
    }

    const agent = await createAgent({ name, mode, apiKey, authMode, systemPrompt, serverId, workspaceId, imageTag })
    return NextResponse.json(agent, { status: 201 })
  } catch (err) {
    console.error('[API] POST /agents error:', err)
    return NextResponse.json(
      { error: 'Failed to create agent' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { getAgent, updateAgent, deleteAgent } from '@/lib/agents/agent-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const agent = await getAgent(id)

    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    return NextResponse.json(agent)
  } catch (err) {
    console.error('[API] GET /agents/[id] error:', err)
    return NextResponse.json(
      { error: 'Failed to get agent' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await getAgent(id)
    if (!existing) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const { name, apiKey, systemPrompt, config, state } = body
    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (apiKey !== undefined) updateData.apiKey = apiKey
    if (systemPrompt !== undefined) updateData.systemPrompt = systemPrompt
    if (config !== undefined) updateData.config = config
    if (state !== undefined) updateData.state = state

    const agent = await updateAgent(id, updateData)
    return NextResponse.json(agent)
  } catch (err) {
    console.error('[API] PUT /agents/[id] error:', err)
    return NextResponse.json(
      { error: 'Failed to update agent' },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    await deleteAgent(id)
    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete agent'
    const status = message === 'Agent not found' ? 404 : 500
    console.error('[API] DELETE /agents/[id] error:', err)
    return NextResponse.json({ error: message }, { status })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { sendCommand, getAgent } from '@/lib/agents/agent-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { type, parameters } = body

    if (!type) {
      return NextResponse.json(
        { error: 'type is required' },
        { status: 400 }
      )
    }

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    await sendCommand(id, type, parameters)

    return NextResponse.json({ success: true, command: type })
  } catch (err) {
    console.error('[API] POST /agents/[id]/command error:', err)
    return NextResponse.json(
      { error: 'Failed to send command' },
      { status: 500 }
    )
  }
}

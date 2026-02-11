import { NextRequest, NextResponse } from 'next/server'
import { sendCommand, getAgent } from '@/lib/agents/agent-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    await sendCommand(id, 'update_claude')

    return NextResponse.json({
      success: true,
      message: 'Claude Code update triggered',
    })
  } catch (err) {
    console.error('[API] POST /agents/[id]/update-claude error:', err)
    return NextResponse.json(
      { error: 'Failed to trigger Claude Code update' },
      { status: 500 }
    )
  }
}

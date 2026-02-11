import { NextRequest, NextResponse } from 'next/server'
import { markAsRead } from '@/lib/agent-network/message-service'

type RouteParams = { params: Promise<{ id: string; mid: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { mid } = await params
    const message = await markAsRead(mid)
    return NextResponse.json(message)
  } catch (err) {
    console.error('[API] POST /agents/[id]/inbox/[mid]/read error:', err)
    return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 })
  }
}

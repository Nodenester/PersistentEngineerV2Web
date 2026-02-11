import { NextRequest, NextResponse } from 'next/server'
import { getMessages, saveMessage, getAgent } from '@/lib/agents/agent-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const { searchParams } = request.nextUrl
    const cursor = searchParams.get('cursor') || undefined
    const limit = parseInt(searchParams.get('limit') || '50', 10)
    const sessionId = searchParams.get('sessionId') || undefined

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const result = await getMessages(id, cursor, Math.min(limit, 100), sessionId)
    return NextResponse.json(result)
  } catch (err) {
    console.error('[API] GET /agents/[id]/messages error:', err)
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { role, content, metadata, sessionId } = body

    if (!role || !content) {
      return NextResponse.json(
        { error: 'role and content are required' },
        { status: 400 }
      )
    }

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const message = await saveMessage(id, role, content, metadata, sessionId)
    return NextResponse.json(message, { status: 201 })
  } catch (err) {
    console.error('[API] POST /agents/[id]/messages error:', err)
    return NextResponse.json(
      { error: 'Failed to save message' },
      { status: 500 }
    )
  }
}

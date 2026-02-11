import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await prisma.agent.findUnique({ where: { id } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const sessions = await prisma.session.findMany({
      where: { agentId: id },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json(sessions)
  } catch (err) {
    console.error('[API] GET /agents/[id]/sessions error:', err)
    return NextResponse.json({ error: 'Failed to list sessions' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, workspaceId } = body

    const agent = await prisma.agent.findUnique({ where: { id } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    // Auto-generate name if not provided
    let sessionName = name
    if (!sessionName) {
      const count = await prisma.session.count({
        where: { agentId: id },
      })
      sessionName = `Session ${count + 1}`
    }

    const session = await prisma.session.create({
      data: {
        agentId: id,
        name: sessionName,
        workspaceId: workspaceId || null,
        state: 'IDLE',
      },
    })

    return NextResponse.json(session, { status: 201 })
  } catch (err) {
    console.error('[API] POST /agents/[id]/sessions error:', err)
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }
}

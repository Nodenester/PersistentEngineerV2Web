import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const trigger = await prisma.eventTrigger.findUnique({
      where: { id },
      include: {
        logs: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    })

    if (!trigger) {
      return NextResponse.json({ error: 'Trigger not found' }, { status: 404 })
    }

    return NextResponse.json(trigger)
  } catch (err) {
    console.error('[API] GET /triggers/[id] error:', err)
    return NextResponse.json({ error: 'Failed to get trigger' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await prisma.eventTrigger.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Trigger not found' }, { status: 404 })
    }

    const trigger = await prisma.eventTrigger.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.enabled !== undefined && { enabled: body.enabled }),
        ...(body.eventType !== undefined && { eventType: body.eventType }),
        ...(body.sourceAgentId !== undefined && { sourceAgentId: body.sourceAgentId || null }),
        ...(body.condition !== undefined && { condition: body.condition }),
        ...(body.targetAgentId !== undefined && { targetAgentId: body.targetAgentId }),
        ...(body.actionType !== undefined && { actionType: body.actionType }),
        ...(body.actionPayload !== undefined && { actionPayload: body.actionPayload }),
        ...(body.cooldownSeconds !== undefined && { cooldownSeconds: body.cooldownSeconds }),
        ...(body.delaySeconds !== undefined && { delaySeconds: body.delaySeconds }),
      },
    })

    return NextResponse.json(trigger)
  } catch (err) {
    console.error('[API] PUT /triggers/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update trigger' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    await prisma.eventTrigger.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /triggers/[id] error:', err)
    return NextResponse.json({ error: 'Failed to delete trigger' }, { status: 500 })
  }
}

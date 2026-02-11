import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { TriggerEventType, TriggerActionType } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const eventType = searchParams.get('eventType')

    const triggers = await prisma.eventTrigger.findMany({
      where: eventType ? { eventType: eventType as TriggerEventType } : undefined,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(triggers)
  } catch (err) {
    console.error('[API] GET /triggers error:', err)
    return NextResponse.json({ error: 'Failed to list triggers' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name, description, eventType, sourceAgentId,
      condition, targetAgentId, actionType, actionPayload,
      cooldownSeconds, delaySeconds,
    } = body

    if (!name || !eventType || !targetAgentId || !actionType) {
      return NextResponse.json(
        { error: 'name, eventType, targetAgentId, and actionType are required' },
        { status: 400 }
      )
    }

    // Validate target agent exists
    const targetAgent = await prisma.agent.findUnique({ where: { id: targetAgentId } })
    if (!targetAgent) {
      return NextResponse.json({ error: 'Target agent not found' }, { status: 404 })
    }

    const trigger = await prisma.eventTrigger.create({
      data: {
        name,
        description: description || null,
        eventType: eventType as TriggerEventType,
        sourceAgentId: sourceAgentId || null,
        condition: condition || null,
        targetAgentId,
        actionType: actionType as TriggerActionType,
        actionPayload: actionPayload || {},
        cooldownSeconds: cooldownSeconds ?? 0,
        delaySeconds: delaySeconds ?? 0,
      },
    })

    return NextResponse.json(trigger, { status: 201 })
  } catch (err) {
    console.error('[API] POST /triggers error:', err)
    return NextResponse.json({ error: 'Failed to create trigger' }, { status: 500 })
  }
}

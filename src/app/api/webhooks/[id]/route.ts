import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const webhook = await prisma.gitHubWebhook.findUnique({
      where: { id },
      include: {
        agent: { select: { id: true, name: true } },
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })

    if (!webhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    return NextResponse.json(webhook)
  } catch (err) {
    console.error('[API] GET /webhooks/[id] error:', err)
    return NextResponse.json({ error: 'Failed to get webhook' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await prisma.gitHubWebhook.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    const {
      name,
      repoUrl,
      events,
      branchFilter,
      actionType,
      messageTemplate,
      enabled,
    } = body

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (repoUrl !== undefined) updateData.repoUrl = repoUrl
    if (events !== undefined) updateData.events = events
    if (branchFilter !== undefined) updateData.branchFilter = branchFilter || null
    if (actionType !== undefined) updateData.actionType = actionType
    if (messageTemplate !== undefined) updateData.messageTemplate = messageTemplate
    if (enabled !== undefined) updateData.enabled = enabled

    const webhook = await prisma.gitHubWebhook.update({
      where: { id },
      data: updateData,
      include: {
        agent: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(webhook)
  } catch (err) {
    console.error('[API] PUT /webhooks/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update webhook' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const existing = await prisma.gitHubWebhook.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    await prisma.gitHubWebhook.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /webhooks/[id] error:', err)
    return NextResponse.json({ error: 'Failed to delete webhook' }, { status: 500 })
  }
}

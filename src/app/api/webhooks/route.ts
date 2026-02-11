import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const webhooks = await prisma.gitHubWebhook.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        agent: { select: { id: true, name: true } },
      },
    })
    return NextResponse.json(webhooks)
  } catch (err) {
    console.error('[API] GET /webhooks error:', err)
    return NextResponse.json({ error: 'Failed to list webhooks' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      agentId,
      repoUrl,
      events,
      branchFilter,
      actionType,
      messageTemplate,
    } = body

    if (!name || !agentId || !repoUrl || !events?.length || !messageTemplate) {
      return NextResponse.json(
        { error: 'name, agentId, repoUrl, events, and messageTemplate are required' },
        { status: 400 }
      )
    }

    const agent = await prisma.agent.findUnique({ where: { id: agentId } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const webhookSecret = crypto.randomBytes(32).toString('hex')

    const webhook = await prisma.gitHubWebhook.create({
      data: {
        name,
        agentId,
        repoUrl,
        webhookSecret,
        events,
        branchFilter: branchFilter || null,
        actionType: actionType || 'PROMPT_AGENT',
        messageTemplate,
      },
      include: {
        agent: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(webhook, { status: 201 })
  } catch (err) {
    console.error('[API] POST /webhooks error:', err)
    return NextResponse.json({ error: 'Failed to create webhook' }, { status: 500 })
  }
}

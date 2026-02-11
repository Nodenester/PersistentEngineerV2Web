import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publishCommand } from '@/lib/redis'
import { renderTemplate } from '@/lib/templates/message-renderer'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const webhook = await prisma.gitHubWebhook.findUnique({
      where: { id },
      include: { agent: { select: { id: true, name: true } } },
    })

    if (!webhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    const testVars: Record<string, string> = {
      event: 'push',
      action: '',
      repo: 'user/test-repo',
      branch: 'main',
      sender: 'test-user',
      url: 'https://github.com/user/test-repo',
      title: '',
      body: '',
      number: '',
      commits: '- Test commit message',
      agent_name: webhook.agent.name,
      agent_id: webhook.agent.id,
    }

    const renderedMessage = renderTemplate(webhook.messageTemplate, testVars)

    await publishCommand(webhook.agentId, {
      type: webhook.actionType === 'SEND_MESSAGE' ? 'send_message' : 'send_task',
      parameters: { task: renderedMessage, content: renderedMessage },
    })

    await prisma.webhookLog.create({
      data: {
        webhookId: webhook.id,
        event: 'push (test)',
        payload: testVars,
        status: 'success',
        renderedMessage,
      },
    })

    await prisma.gitHubWebhook.update({
      where: { id },
      data: {
        triggerCount: { increment: 1 },
        lastTriggeredAt: new Date(),
      },
    })

    return NextResponse.json({ message: 'Test sent', rendered: renderedMessage })
  } catch (err) {
    console.error('[API] POST /webhooks/[id]/test error:', err)
    return NextResponse.json({ error: 'Failed to send test' }, { status: 500 })
  }
}

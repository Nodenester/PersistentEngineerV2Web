import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { publishCommand } from '@/lib/redis'
import { renderTemplate } from '@/lib/templates/message-renderer'

function verifySignature(secret: string, rawBody: string, signature: string): boolean {
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}

function extractPayloadVars(event: string, payload: Record<string, unknown>): Record<string, string> {
  const action = (payload.action as string) ?? ''
  const repo = (payload.repository as Record<string, unknown>)?.full_name as string ?? ''
  const sender = (payload.sender as Record<string, unknown>)?.login as string ?? ''
  const url = (payload.repository as Record<string, unknown>)?.html_url as string ?? ''

  let branch = ''
  let title = ''
  let body = ''
  let number = ''
  let commits = ''

  if (event === 'push') {
    const ref = (payload.ref as string) ?? ''
    branch = ref.replace('refs/heads/', '')
    const commitList = (payload.commits as Array<Record<string, unknown>>) ?? []
    commits = commitList.map((c) => `- ${(c.message as string ?? '').split('\n')[0]}`).join('\n')
  } else if (event === 'pull_request') {
    const pr = payload.pull_request as Record<string, unknown> ?? {}
    title = (pr.title as string) ?? ''
    body = (pr.body as string) ?? ''
    number = String(pr.number ?? '')
    const head = pr.head as Record<string, unknown> ?? {}
    branch = (head.ref as string) ?? ''
  } else if (event === 'issues') {
    const issue = payload.issue as Record<string, unknown> ?? {}
    title = (issue.title as string) ?? ''
    body = (issue.body as string) ?? ''
    number = String(issue.number ?? '')
  } else if (event === 'issue_comment') {
    const comment = payload.comment as Record<string, unknown> ?? {}
    body = (comment.body as string) ?? ''
    const issue = payload.issue as Record<string, unknown> ?? {}
    title = (issue.title as string) ?? ''
    number = String(issue.number ?? '')
  } else if (event === 'release') {
    const release = payload.release as Record<string, unknown> ?? {}
    title = (release.name as string) ?? ''
    body = (release.body as string) ?? ''
    branch = (release.tag_name as string) ?? ''
  }

  return { event, action, repo, branch, sender, url, title, body, number, commits }
}

function getBranchFromPayload(event: string, payload: Record<string, unknown>): string | null {
  if (event === 'push') {
    const ref = (payload.ref as string) ?? ''
    return ref.replace('refs/heads/', '')
  }
  if (event === 'pull_request') {
    const pr = payload.pull_request as Record<string, unknown> ?? {}
    const head = pr.head as Record<string, unknown> ?? {}
    return (head.ref as string) ?? null
  }
  return null
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const webhookId = searchParams.get('id')

    if (!webhookId) {
      return NextResponse.json({ error: 'Missing webhook id' }, { status: 400 })
    }

    const rawBody = await request.text()
    const signature = request.headers.get('x-hub-signature-256') ?? ''
    const eventType = request.headers.get('x-github-event') ?? 'ping'

    // Handle ping event
    if (eventType === 'ping') {
      return NextResponse.json({ message: 'pong' })
    }

    const webhook = await prisma.gitHubWebhook.findUnique({
      where: { id: webhookId },
      include: { agent: { select: { id: true, name: true } } },
    })

    if (!webhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }

    if (!webhook.enabled) {
      await prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event: eventType,
          payload: {},
          status: 'ignored',
          renderedMessage: null,
          error: 'Webhook is disabled',
        },
      })
      return NextResponse.json({ message: 'Webhook disabled' }, { status: 200 })
    }

    // Verify signature
    if (!verifySignature(webhook.webhookSecret, rawBody, signature)) {
      await prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event: eventType,
          payload: {},
          status: 'failed',
          error: 'Signature verification failed',
        },
      })
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const payload = JSON.parse(rawBody)

    // Check if event is in webhook's events list
    if (!webhook.events.includes(eventType)) {
      await prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event: eventType,
          payload: { event: eventType },
          status: 'ignored',
          error: `Event "${eventType}" not in webhook events list`,
        },
      })
      return NextResponse.json({ message: 'Event not subscribed' }, { status: 200 })
    }

    // Check branch filter
    if (webhook.branchFilter) {
      const branch = getBranchFromPayload(eventType, payload)
      if (branch) {
        try {
          const regex = new RegExp(webhook.branchFilter)
          if (!regex.test(branch)) {
            await prisma.webhookLog.create({
              data: {
                webhookId: webhook.id,
                event: eventType,
                payload: { event: eventType, branch },
                status: 'ignored',
                error: `Branch "${branch}" does not match filter "${webhook.branchFilter}"`,
              },
            })
            return NextResponse.json({ message: 'Branch filtered out' }, { status: 200 })
          }
        } catch {
          // Invalid regex, skip filter
        }
      }
    }

    // Render message template
    const vars = extractPayloadVars(eventType, payload)
    vars.agent_name = webhook.agent.name
    vars.agent_id = webhook.agent.id
    const renderedMessage = renderTemplate(webhook.messageTemplate, vars)

    // Send task to agent via Redis
    try {
      await publishCommand(webhook.agentId, {
        type: webhook.actionType === 'SEND_MESSAGE' ? 'send_message' : 'send_task',
        parameters: { task: renderedMessage, content: renderedMessage },
      })
    } catch (err) {
      await prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event: eventType,
          payload: { event: eventType },
          status: 'failed',
          renderedMessage,
          error: `Failed to send command: ${err instanceof Error ? err.message : 'Unknown error'}`,
        },
      })
      return NextResponse.json({ error: 'Failed to dispatch' }, { status: 500 })
    }

    // Create log entry
    await prisma.webhookLog.create({
      data: {
        webhookId: webhook.id,
        event: eventType,
        payload: { event: eventType, action: vars.action, repo: vars.repo, branch: vars.branch, sender: vars.sender },
        status: 'success',
        renderedMessage,
      },
    })

    // Update stats
    await prisma.gitHubWebhook.update({
      where: { id: webhook.id },
      data: {
        triggerCount: { increment: 1 },
        lastTriggeredAt: new Date(),
      },
    })

    return NextResponse.json({ message: 'OK', rendered: renderedMessage })
  } catch (err) {
    console.error('[API] POST /webhooks/github error:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

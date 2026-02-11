import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface ActivityEvent {
  type: 'task' | 'cron' | 'trigger' | 'error'
  description: string
  agentName?: string
  status?: string
  timestamp: string
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50)

    const [recentMessages, cronLogs, triggerLogs] = await Promise.all([
      prisma.chatMessage.findMany({
        where: { role: { in: ['user', 'error'] } },
        orderBy: { timestamp: 'desc' },
        take: limit,
        include: { agent: { select: { name: true } } },
      }),
      prisma.cronJobLog.findMany({
        orderBy: { startedAt: 'desc' },
        take: limit,
        include: {
          cronJob: { select: { name: true, agent: { select: { name: true } } } },
        },
      }),
      prisma.triggerLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        include: {
          trigger: { select: { name: true } },
        },
      }),
    ])

    const events: ActivityEvent[] = []

    for (const msg of recentMessages) {
      if (msg.role === 'user') {
        const preview =
          msg.content.length > 60
            ? msg.content.slice(0, 60) + '...'
            : msg.content
        events.push({
          type: 'task',
          description: `Task submitted: "${preview}"`,
          agentName: msg.agent.name,
          status: 'submitted',
          timestamp: msg.timestamp.toISOString(),
        })
      } else if (msg.role === 'error') {
        events.push({
          type: 'error',
          description: `Error: ${msg.content.slice(0, 80)}`,
          agentName: msg.agent.name,
          status: 'error',
          timestamp: msg.timestamp.toISOString(),
        })
      }
    }

    for (const log of cronLogs) {
      events.push({
        type: 'cron',
        description: `Cron "${log.cronJob.name}" ${log.status}`,
        agentName: log.cronJob.agent.name,
        status: log.status,
        timestamp: log.startedAt.toISOString(),
      })
    }

    for (const log of triggerLogs) {
      events.push({
        type: 'trigger',
        description: `Trigger "${log.trigger.name}" ${log.status}`,
        agentName: log.sourceAgent ?? undefined,
        status: log.status,
        timestamp: log.createdAt.toISOString(),
      })
    }

    // Sort by timestamp descending, take the limit
    events.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )

    return NextResponse.json(events.slice(0, limit))
  } catch (err) {
    console.error('[API] GET /dashboard/activity error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch activity' },
      { status: 500 }
    )
  }
}

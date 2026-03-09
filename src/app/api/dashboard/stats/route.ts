import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Core agent counts (always work)
    const [
      totalAgents,
      activeAgents,
      idleAgents,
      errorAgents,
      offlineAgents,
      startingAgents,
      tasksToday,
      messagesTotal,
    ] = await Promise.all([
      prisma.agent.count(),
      prisma.agent.count({ where: { state: 'WORKING' } }),
      prisma.agent.count({ where: { state: 'IDLE' } }),
      prisma.agent.count({ where: { state: 'ERROR' } }),
      prisma.agent.count({ where: { state: 'OFFLINE' } }),
      prisma.agent.count({ where: { state: 'STARTING' } }),
      prisma.chatMessage.count({
        where: { role: 'user', timestamp: { gte: today } },
      }),
      prisma.chatMessage.count(),
    ])

    // Automation counts (may fail if tables are new/empty, fallback to 0)
    let cronJobsActive = 0
    let triggersActive = 0
    try {
      cronJobsActive = await prisma.cronJob.count({ where: { enabled: true } })
    } catch { /* table may not exist yet */ }
    try {
      triggersActive = await prisma.eventTrigger.count({ where: { enabled: true } })
    } catch { /* table may not exist yet */ }

    return NextResponse.json({
      totalAgents,
      activeAgents,
      idleAgents,
      errorAgents,
      offlineAgents,
      startingAgents,
      tasksToday,
      messagesTotal,
      cronJobsActive,
      triggersActive,
    })
  } catch (err) {
    console.error('[API] GET /dashboard/stats error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}

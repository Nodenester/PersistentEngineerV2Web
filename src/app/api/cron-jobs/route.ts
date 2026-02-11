import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { scheduleCronJob } from '@/lib/scheduler/cron-service'
import type { ScheduleType, CronActionType } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const agentId = searchParams.get('agentId')

    const jobs = await prisma.cronJob.findMany({
      where: agentId ? { agentId } : undefined,
      include: { agent: { select: { id: true, name: true, state: true } } },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(jobs)
  } catch (err) {
    console.error('[API] GET /cron-jobs error:', err)
    return NextResponse.json({ error: 'Failed to list cron jobs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name, description, agentId, scheduleType, cronExpression,
      intervalMinutes, timezone, actionType, actionPayload,
      retryOnFailure, maxRetries, cooldownMinutes,
    } = body

    if (!name || !agentId || !scheduleType || !actionType) {
      return NextResponse.json(
        { error: 'name, agentId, scheduleType, and actionType are required' },
        { status: 400 }
      )
    }

    const agent = await prisma.agent.findUnique({ where: { id: agentId } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const job = await prisma.cronJob.create({
      data: {
        name,
        description: description || null,
        agentId,
        scheduleType: scheduleType as ScheduleType,
        cronExpression: cronExpression || null,
        intervalMinutes: intervalMinutes ? Number(intervalMinutes) : null,
        timezone: timezone || 'UTC',
        actionType: actionType as CronActionType,
        actionPayload: actionPayload || {},
        retryOnFailure: retryOnFailure ?? false,
        maxRetries: maxRetries ?? 3,
        cooldownMinutes: cooldownMinutes ?? 0,
      },
      include: { agent: { select: { id: true, name: true, state: true } } },
    })

    // Schedule it immediately if enabled
    scheduleCronJob(job)

    return NextResponse.json(job, { status: 201 })
  } catch (err) {
    console.error('[API] POST /cron-jobs error:', err)
    return NextResponse.json({ error: 'Failed to create cron job' }, { status: 500 })
  }
}

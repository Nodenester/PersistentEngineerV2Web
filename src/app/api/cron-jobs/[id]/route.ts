import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { scheduleCronJob, unscheduleCronJob } from '@/lib/scheduler/cron-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const job = await prisma.cronJob.findUnique({
      where: { id },
      include: {
        agent: { select: { id: true, name: true, state: true } },
        logs: { orderBy: { startedAt: 'desc' }, take: 10 },
      },
    })

    if (!job) {
      return NextResponse.json({ error: 'Cron job not found' }, { status: 404 })
    }

    return NextResponse.json(job)
  } catch (err) {
    console.error('[API] GET /cron-jobs/[id] error:', err)
    return NextResponse.json({ error: 'Failed to get cron job' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await prisma.cronJob.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Cron job not found' }, { status: 404 })
    }

    const job = await prisma.cronJob.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.scheduleType !== undefined && { scheduleType: body.scheduleType }),
        ...(body.cronExpression !== undefined && { cronExpression: body.cronExpression }),
        ...(body.intervalMinutes !== undefined && { intervalMinutes: body.intervalMinutes }),
        ...(body.timezone !== undefined && { timezone: body.timezone }),
        ...(body.actionType !== undefined && { actionType: body.actionType }),
        ...(body.actionPayload !== undefined && { actionPayload: body.actionPayload }),
        ...(body.retryOnFailure !== undefined && { retryOnFailure: body.retryOnFailure }),
        ...(body.maxRetries !== undefined && { maxRetries: body.maxRetries }),
        ...(body.cooldownMinutes !== undefined && { cooldownMinutes: body.cooldownMinutes }),
      },
      include: { agent: { select: { id: true, name: true, state: true } } },
    })

    // Reschedule if schedule-related fields changed
    if (job.enabled) {
      scheduleCronJob(job)
    }

    return NextResponse.json(job)
  } catch (err) {
    console.error('[API] PUT /cron-jobs/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update cron job' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    unscheduleCronJob(id)

    await prisma.cronJob.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /cron-jobs/[id] error:', err)
    return NextResponse.json({ error: 'Failed to delete cron job' }, { status: 500 })
  }
}

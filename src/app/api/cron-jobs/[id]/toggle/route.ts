import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { scheduleCronJob, unscheduleCronJob } from '@/lib/scheduler/cron-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const existing = await prisma.cronJob.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json({ error: 'Cron job not found' }, { status: 404 })
    }

    const job = await prisma.cronJob.update({
      where: { id },
      data: { enabled: !existing.enabled },
      include: { agent: { select: { id: true, name: true, state: true } } },
    })

    if (job.enabled) {
      scheduleCronJob(job)
    } else {
      unscheduleCronJob(job.id)
    }

    return NextResponse.json(job)
  } catch (err) {
    console.error('[API] POST /cron-jobs/[id]/toggle error:', err)
    return NextResponse.json({ error: 'Failed to toggle cron job' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { executeCronJob } from '@/lib/scheduler/cron-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const job = await prisma.cronJob.findUnique({ where: { id } })

    if (!job) {
      return NextResponse.json({ error: 'Cron job not found' }, { status: 404 })
    }

    // Execute immediately (ignore enabled state for manual runs)
    await executeCronJob(job)

    return NextResponse.json({ success: true, message: 'Job executed' })
  } catch (err) {
    console.error('[API] POST /cron-jobs/[id]/run error:', err)
    return NextResponse.json({ error: 'Failed to run cron job' }, { status: 500 })
  }
}

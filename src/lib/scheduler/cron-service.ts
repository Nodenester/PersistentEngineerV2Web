import cron, { type ScheduledTask } from 'node-cron'
import { prisma } from '@/lib/prisma'
import { publishCommand, getRedisClient } from '@/lib/redis'
import { renderTemplate } from '@/lib/templates/message-renderer'
import type { CronJob, CronActionType } from '@prisma/client'

const scheduled = new Map<string, ScheduledTask>()

// ---------------------------------------------------------------------------
// Init: load all enabled jobs and schedule them
// ---------------------------------------------------------------------------
export async function initScheduler(): Promise<void> {
  const jobs = await prisma.cronJob.findMany({ where: { enabled: true } })
  for (const job of jobs) {
    scheduleCronJob(job)
  }
  console.log(`[CronService] Initialised ${jobs.length} cron jobs`)
}

// ---------------------------------------------------------------------------
// Schedule a single job
// ---------------------------------------------------------------------------
export function scheduleCronJob(job: CronJob): void {
  // Remove existing schedule if any
  unscheduleCronJob(job.id)

  const expression = toCronExpression(job)
  if (!expression) {
    console.warn(`[CronService] No valid cron expression for job ${job.id}`)
    return
  }

  if (!cron.validate(expression)) {
    console.warn(`[CronService] Invalid cron expression "${expression}" for job ${job.id}`)
    return
  }

  const task = cron.schedule(expression, () => {
    executeCronJob(job).catch((err) =>
      console.error(`[CronService] Error executing job ${job.id}:`, err)
    )
  }, { timezone: job.timezone })

  scheduled.set(job.id, task)

  // Persist nextRunAt
  const nextRunAt = computeNextRunAt(expression)
  if (nextRunAt) {
    prisma.cronJob.update({ where: { id: job.id }, data: { nextRunAt } }).catch(() => {})
  }
}

// ---------------------------------------------------------------------------
// Unschedule a job
// ---------------------------------------------------------------------------
export function unscheduleCronJob(jobId: string): void {
  const existing = scheduled.get(jobId)
  if (existing) {
    existing.stop()
    scheduled.delete(jobId)
  }
}

// ---------------------------------------------------------------------------
// Execute a cron job action
// ---------------------------------------------------------------------------
export async function executeCronJob(job: CronJob): Promise<void> {
  const startedAt = new Date()
  const startMs = Date.now()

  // Reload latest from DB (job may have been updated / disabled)
  const current = await prisma.cronJob.findUnique({
    where: { id: job.id },
    include: { agent: true },
  })
  if (!current || !current.enabled) return

  // Cooldown check
  if (current.cooldownMinutes > 0 && current.lastRunAt) {
    const cooldownMs = current.cooldownMinutes * 60_000
    if (Date.now() - current.lastRunAt.getTime() < cooldownMs) {
      await prisma.cronJobLog.create({
        data: { cronJobId: job.id, status: 'skipped', output: 'Cooldown active', startedAt },
      })
      return
    }
  }

  const payload = current.actionPayload as Record<string, string> | null
  const context: Record<string, string> = {
    agent_name: current.agent.name,
    agent_id: current.agentId,
    job_name: current.name,
    schedule: current.cronExpression || `every ${current.intervalMinutes}m`,
    run_count: String(current.runCount + 1),
  }

  let retries = 0
  const maxRetries = current.retryOnFailure ? current.maxRetries : 0

  while (retries <= maxRetries) {
    try {
      await executeAction(current.actionType, current.agentId, payload, context)

      const duration = Date.now() - startMs
      const expression = toCronExpression(current)
      const nextRunAt = expression ? computeNextRunAt(expression) : null

      await prisma.cronJob.update({
        where: { id: current.id },
        data: {
          lastRunAt: startedAt,
          runCount: { increment: 1 },
          ...(nextRunAt && { nextRunAt }),
        },
      })

      await prisma.cronJobLog.create({
        data: {
          cronJobId: current.id,
          status: 'success',
          output: `Action ${current.actionType} executed`,
          duration,
          startedAt,
        },
      })

      return
    } catch (err) {
      retries++
      if (retries > maxRetries) {
        const duration = Date.now() - startMs
        const errorMsg = err instanceof Error ? err.message : String(err)

        await prisma.cronJobLog.create({
          data: {
            cronJobId: current.id,
            status: 'failed',
            error: errorMsg,
            duration,
            startedAt,
          },
        })

        await prisma.cronJob.update({
          where: { id: current.id },
          data: { lastRunAt: startedAt, runCount: { increment: 1 } },
        })
      } else {
        // Short delay before retry
        await new Promise((r) => setTimeout(r, 2000 * retries))
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Shared action executor (used by cron and triggers)
// ---------------------------------------------------------------------------
export async function executeAction(
  actionType: CronActionType | string,
  agentId: string,
  payload: Record<string, string> | null,
  context: Record<string, string>
): Promise<void> {
  const content = payload?.content
    ? renderTemplate(payload.content, context)
    : ''

  switch (actionType) {
    case 'PROMPT_AGENT':
      await publishCommand(agentId, {
        type: 'send_task',
        parameters: { task: content },
      })
      break

    case 'SEND_MESSAGE':
      await prisma.chatMessage.create({
        data: {
          agentId,
          role: 'system',
          content,
          metadata: { source: 'cron', ...context },
        },
      })
      // Also publish so the daemon picks it up
      const redis = getRedisClient()
      await redis.publish(
        `agent:${agentId}:events`,
        JSON.stringify({ type: 'system_message', data: { content } })
      )
      break

    case 'START_AGENT':
      await publishCommand(agentId, { type: 'start' })
      break

    case 'STOP_AGENT':
      await publishCommand(agentId, { type: 'stop_task' })
      break

    case 'RESTART_AGENT':
      await publishCommand(agentId, { type: 'stop_task' })
      await new Promise((r) => setTimeout(r, 2000))
      await publishCommand(agentId, { type: 'start' })
      break

    default:
      throw new Error(`Unknown action type: ${actionType}`)
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function toCronExpression(job: Pick<CronJob, 'scheduleType' | 'cronExpression' | 'intervalMinutes'>): string | null {
  switch (job.scheduleType) {
    case 'CRON':
      return job.cronExpression || null
    case 'INTERVAL':
      if (!job.intervalMinutes || job.intervalMinutes <= 0) return null
      return `*/${job.intervalMinutes} * * * *`
    case 'DAILY':
      // cronExpression stores the time part, e.g. "0 9 * * *"
      return job.cronExpression || '0 0 * * *'
    case 'WEEKLY':
      return job.cronExpression || '0 0 * * 1'
    case 'MONTHLY':
      return job.cronExpression || '0 0 1 * *'
    case 'ONE_TIME':
      // One-time jobs use nextRunAt for scheduling; handled separately
      return job.cronExpression || null
    default:
      return null
  }
}

function computeNextRunAt(cronExpression: string): Date | null {
  try {
    // Simple calculation: walk forward from now in 1-minute steps
    // node-cron doesn't expose next-run, so we do a quick estimate
    const now = new Date()
    const parts = cronExpression.split(' ')
    if (parts.length < 5) return null

    // For interval-based (*/N * * * *), next run is in N minutes
    const minutePart = parts[0]
    if (minutePart.startsWith('*/')) {
      const interval = parseInt(minutePart.slice(2), 10)
      if (!isNaN(interval) && interval > 0) {
        const next = new Date(now.getTime() + interval * 60_000)
        return next
      }
    }

    // For fixed-time expressions, estimate next occurrence
    // This is approximate; a proper library like cron-parser would be better
    // For now, add 24h as a safe default for daily+ schedules
    return new Date(now.getTime() + 86_400_000)
  } catch {
    return null
  }
}

export function getScheduledJobCount(): number {
  return scheduled.size
}

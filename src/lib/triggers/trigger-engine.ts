import { prisma } from '@/lib/prisma'
import { getRedisSubscriber } from '@/lib/redis'
import { executeAction } from '@/lib/scheduler/cron-service'
import { renderTemplate } from '@/lib/templates/message-renderer'
import type { TriggerEventType } from '@prisma/client'

let initialised = false

// ---------------------------------------------------------------------------
// Map Redis event type strings to TriggerEventType enum values
// ---------------------------------------------------------------------------
const EVENT_MAP: Record<string, TriggerEventType> = {
  state_change: 'AGENT_STATE_CHANGED',
  agent_online: 'AGENT_ONLINE',
  agent_offline: 'AGENT_OFFLINE',
  started_working: 'AGENT_STARTED_WORKING',
  finished_working: 'AGENT_FINISHED_WORKING',
  agent_error: 'AGENT_ERROR',
  task_completed: 'TASK_COMPLETED',
  task_failed: 'TASK_FAILED',
  message_received: 'MESSAGE_RECEIVED',
  session_started: 'SESSION_STARTED',
  session_ended: 'SESSION_ENDED',
  cron_job_completed: 'CRON_JOB_COMPLETED',
  cron_job_failed: 'CRON_JOB_FAILED',
  webhook_received: 'WEBHOOK_RECEIVED',
  credential_expired: 'CREDENTIAL_EXPIRED',
  container_health_failed: 'CONTAINER_HEALTH_FAILED',
}

// ---------------------------------------------------------------------------
// Init: subscribe to Redis event channels
// ---------------------------------------------------------------------------
export async function initTriggerEngine(): Promise<void> {
  if (initialised) return
  initialised = true

  const sub = getRedisSubscriber()

  // Subscribe to the agent events pattern
  await sub.psubscribe('agent:*:events')

  sub.on('pmessage', (_pattern, channel, message) => {
    handleEvent(channel, message).catch((err) =>
      console.error('[TriggerEngine] Error handling event:', err)
    )
  })

  console.log('[TriggerEngine] Initialised, listening on agent:*:events')
}

// ---------------------------------------------------------------------------
// Handle an incoming Redis event
// ---------------------------------------------------------------------------
async function handleEvent(channel: string, raw: string): Promise<void> {
  // Extract agentId from channel  agent:{agentId}:events
  const match = channel.match(/^agent:(.+):events$/)
  if (!match) return

  const sourceAgentId = match[1]

  let event: { type?: string; data?: Record<string, string> }
  try {
    event = JSON.parse(raw)
  } catch {
    return
  }

  const eventType = event.type ? EVENT_MAP[event.type] : null
  if (!eventType) return

  // Find all enabled triggers matching this event
  const triggers = await prisma.eventTrigger.findMany({
    where: {
      enabled: true,
      eventType,
      OR: [
        { sourceAgentId: null },
        { sourceAgentId: sourceAgentId },
      ],
    },
  })

  for (const trigger of triggers) {
    processTrigger(trigger, sourceAgentId, eventType, event.data || {}).catch(
      (err) => console.error(`[TriggerEngine] Trigger ${trigger.id} failed:`, err)
    )
  }
}

// ---------------------------------------------------------------------------
// Evaluate & execute a single trigger
// ---------------------------------------------------------------------------
async function processTrigger(
  trigger: Awaited<ReturnType<typeof prisma.eventTrigger.findFirst>> & {},
  sourceAgentId: string,
  eventType: string,
  eventData: Record<string, string>
): Promise<void> {
  // 1. Evaluate condition
  if (trigger.condition) {
    const condition = trigger.condition as Record<string, string>
    const conditionMet = Object.entries(condition).every(
      ([key, value]) => eventData[key] === value
    )
    if (!conditionMet) {
      await prisma.triggerLog.create({
        data: {
          triggerId: trigger.id,
          eventType,
          sourceAgent: sourceAgentId,
          status: 'skipped_condition',
        },
      })
      return
    }
  }

  // 2. Cooldown check
  if (trigger.cooldownSeconds > 0 && trigger.lastTriggeredAt) {
    const cooldownMs = trigger.cooldownSeconds * 1000
    if (Date.now() - trigger.lastTriggeredAt.getTime() < cooldownMs) {
      await prisma.triggerLog.create({
        data: {
          triggerId: trigger.id,
          eventType,
          sourceAgent: sourceAgentId,
          status: 'skipped_cooldown',
        },
      })
      return
    }
  }

  // 3. Delay
  if (trigger.delaySeconds > 0) {
    await new Promise((r) => setTimeout(r, trigger.delaySeconds * 1000))
  }

  // 4. Build context
  const targetAgent = await prisma.agent.findUnique({
    where: { id: trigger.targetAgentId },
  })

  const context: Record<string, string> = {
    ...eventData,
    event_type: eventType,
    agent_id: sourceAgentId,
    agent_name: eventData.agent_name || sourceAgentId,
    target_agent_id: trigger.targetAgentId,
    target_agent_name: targetAgent?.name || trigger.targetAgentId,
  }

  const payload = trigger.actionPayload as Record<string, string> | null

  // 5. Execute action
  try {
    await executeAction(trigger.actionType, trigger.targetAgentId, payload, context)

    const renderedAction = payload?.content
      ? renderTemplate(payload.content, context)
      : trigger.actionType

    await prisma.eventTrigger.update({
      where: { id: trigger.id },
      data: {
        lastTriggeredAt: new Date(),
        triggerCount: { increment: 1 },
      },
    })

    await prisma.triggerLog.create({
      data: {
        triggerId: trigger.id,
        eventType,
        sourceAgent: sourceAgentId,
        status: 'fired',
        renderedAction,
      },
    })
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    await prisma.triggerLog.create({
      data: {
        triggerId: trigger.id,
        eventType,
        sourceAgent: sourceAgentId,
        status: 'failed',
        renderedAction: errorMsg,
      },
    })
  }
}

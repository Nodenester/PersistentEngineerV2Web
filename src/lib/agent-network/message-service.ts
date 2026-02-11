import { prisma } from '@/lib/prisma'
import { getRedisClient } from '@/lib/redis'
import type { Prisma } from '@prisma/client'

export async function sendMessage(
  fromAgentId: string,
  toAgentId: string,
  content: string,
  metadata?: Record<string, unknown>
) {
  const message = await prisma.agentMessage.create({
    data: {
      fromAgentId,
      toAgentId,
      content,
      metadata: (metadata || {}) as Prisma.InputJsonValue,
    },
  })

  const redis = getRedisClient()
  await redis.publish(
    `agent:${toAgentId}:events`,
    JSON.stringify({
      type: 'message_received',
      data: {
        messageId: message.id,
        fromAgentId,
        content: content.slice(0, 200),
        timestamp: message.createdAt.toISOString(),
      },
    })
  )

  return message
}

export async function sendTeamMessage(
  fromAgentId: string,
  teamId: string,
  content: string,
  metadata?: Record<string, unknown>
) {
  const message = await prisma.agentMessage.create({
    data: {
      fromAgentId,
      teamId,
      content,
      metadata: (metadata || {}) as Prisma.InputJsonValue,
    },
  })

  // Get all team members and notify them
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { agents: { select: { id: true } } },
  })

  if (team) {
    const redis = getRedisClient()
    await Promise.all(
      team.agents
        .filter((a) => a.id !== fromAgentId)
        .map((agent) =>
          redis.publish(
            `agent:${agent.id}:events`,
            JSON.stringify({
              type: 'message_received',
              data: {
                messageId: message.id,
                fromAgentId,
                teamId,
                teamName: team.name,
                content: content.slice(0, 200),
                timestamp: message.createdAt.toISOString(),
              },
            })
          )
        )
    )
  }

  return message
}

export async function getInbox(
  agentId: string,
  options: { limit?: number; cursor?: string; unreadOnly?: boolean }
) {
  const { limit = 50, cursor, unreadOnly } = options

  // Get the agent's teamId
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: { teamId: true },
  })

  const where: Prisma.AgentMessageWhereInput = {
    OR: [
      { toAgentId: agentId },
      ...(agent?.teamId ? [{ teamId: agent.teamId }] : []),
    ],
  }

  if (unreadOnly) {
    where.readAt = null
  }

  if (cursor) {
    where.createdAt = { lt: new Date(cursor) }
  }

  const messages = await prisma.agentMessage.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  })

  let nextCursor: string | null = null
  if (messages.length > limit) {
    const last = messages.pop()!
    nextCursor = last.createdAt.toISOString()
  }

  return { messages, nextCursor }
}

export async function getConversation(
  agent1Id: string,
  agent2Id: string,
  options: { limit?: number; cursor?: string }
) {
  const { limit = 50, cursor } = options

  const where: Prisma.AgentMessageWhereInput = {
    teamId: null,
    OR: [
      { fromAgentId: agent1Id, toAgentId: agent2Id },
      { fromAgentId: agent2Id, toAgentId: agent1Id },
    ],
  }

  if (cursor) {
    where.createdAt = { lt: new Date(cursor) }
  }

  const messages = await prisma.agentMessage.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  })

  let nextCursor: string | null = null
  if (messages.length > limit) {
    const last = messages.pop()!
    nextCursor = last.createdAt.toISOString()
  }

  return { messages: messages.reverse(), nextCursor }
}

export async function getTeamMessages(
  teamId: string,
  options: { limit?: number; cursor?: string }
) {
  const { limit = 50, cursor } = options

  const where: Prisma.AgentMessageWhereInput = { teamId }
  if (cursor) {
    where.createdAt = { lt: new Date(cursor) }
  }

  const messages = await prisma.agentMessage.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
  })

  let nextCursor: string | null = null
  if (messages.length > limit) {
    const last = messages.pop()!
    nextCursor = last.createdAt.toISOString()
  }

  return { messages: messages.reverse(), nextCursor }
}

export async function getUnreadCount(agentId: string): Promise<number> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: { teamId: true },
  })

  return prisma.agentMessage.count({
    where: {
      readAt: null,
      OR: [
        { toAgentId: agentId },
        ...(agent?.teamId ? [{ teamId: agent.teamId }] : []),
      ],
      NOT: { fromAgentId: agentId },
    },
  })
}

export async function markAsRead(messageId: string) {
  return prisma.agentMessage.update({
    where: { id: messageId },
    data: { readAt: new Date() },
  })
}

export async function markAllAsRead(agentId: string) {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: { teamId: true },
  })

  return prisma.agentMessage.updateMany({
    where: {
      readAt: null,
      OR: [
        { toAgentId: agentId },
        ...(agent?.teamId ? [{ teamId: agent.teamId }] : []),
      ],
      NOT: { fromAgentId: agentId },
    },
    data: { readAt: new Date() },
  })
}

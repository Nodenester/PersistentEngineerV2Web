import { prisma } from '@/lib/prisma'
import {
  publishCommand,
  getAgentState as getRedisAgentState,
  setSystemPrompt,
} from '@/lib/redis'
import {
  createAgentContainer,
  startContainer,
  stopContainer,
  removeContainer,
  getContainer,
} from '@/lib/docker'
import type { Agent, AgentMode, Prisma } from '@prisma/client'

export interface CreateAgentInput {
  name: string
  mode: AgentMode
  apiKey?: string
  authMode?: 'subscription' | 'apikey'
  systemPrompt?: string
  serverId?: string
  workspaceId?: string
  imageTag?: string
}

export interface AgentWithState extends Agent {
  redisState?: Record<string, string>
}

// Host-side Redis URL (for web app to connect)
const REDIS_URL_HOST = process.env.REDIS_URL || 'redis://localhost:6381'
// Docker-internal Redis URL (for agent containers on pe-v2-network)
const REDIS_URL_CONTAINER = process.env.REDIS_URL_CONTAINER || 'redis://pe-v2-redis:6379'
const DEFAULT_IMAGE = process.env.DEFAULT_AGENT_IMAGE || 'pe-v2-agent:latest'

export async function createAgent(data: CreateAgentInput): Promise<Agent> {
  // Normalize authMode: frontend sends lowercase, DB expects enum
  const rawAuth = data.authMode || (data.apiKey ? 'apikey' : 'subscription')
  const isSubscription = rawAuth === 'subscription'
  const dbAuthMode = isSubscription ? 'SUBSCRIPTION' as const : 'API_KEY' as const
  const dockerAuthMode = isSubscription ? 'subscription' as const : 'apikey' as const

  const selectedImage = data.imageTag || DEFAULT_IMAGE

  const agent = await prisma.agent.create({
    data: {
      name: data.name,
      mode: data.mode,
      apiKey: data.apiKey,
      systemPrompt: data.systemPrompt,
      serverId: data.serverId,
      authMode: dbAuthMode,
      state: 'OFFLINE',
      workspaceId: data.workspaceId || null,
      imageTag: data.imageTag || null,
    },
  })

  const canCreateContainer = data.mode === 'CONTAINER' && (dockerAuthMode === 'subscription' || data.apiKey)
  if (canCreateContainer) {
    try {
      const containerId = await createAgentContainer({
        name: `pe-agent-${agent.id}`,
        image: selectedImage,
        apiKey: data.apiKey,
        authMode: dockerAuthMode,
        redisUrl: REDIS_URL_CONTAINER,
        agentId: agent.id,
        agentName: data.name,
      })

      await startContainer(containerId)

      // Inspect container to get dynamically assigned ports
      let vncUrl: string | null = null
      let vncPort: number | null = null
      let healthPort: number | null = null
      try {
        const info = await getContainer(containerId)
        const ports = info.NetworkSettings.Ports
        const vncBinding = ports?.['6080/tcp']
        if (vncBinding?.[0]?.HostPort) {
          vncPort = parseInt(vncBinding[0].HostPort, 10)
          const host = process.env.HOST_ADDRESS || 'localhost'
          vncUrl = `http://${host}:${vncPort}/vnc.html`
        }
        const healthBinding = ports?.['8080/tcp']
        if (healthBinding?.[0]?.HostPort) {
          healthPort = parseInt(healthBinding[0].HostPort, 10)
        }
      } catch (err) {
        console.error(`[AgentService] Failed to inspect container ports:`, err)
      }

      await prisma.agent.update({
        where: { id: agent.id },
        data: {
          containerId,
          state: 'STARTING',
          vncUrl,
          vncPort,
          healthPort,
        },
      })
    } catch (err) {
      console.error(`[AgentService] Failed to create container for ${agent.id}:`, err)
      await prisma.agent.update({
        where: { id: agent.id },
        data: { state: 'ERROR' },
      })
    }
  }

  if (data.systemPrompt) {
    await setSystemPrompt(agent.id, data.systemPrompt)
  }

  return prisma.agent.findUniqueOrThrow({ where: { id: agent.id } })
}

export async function listAgents(filters?: {
  mode?: AgentMode
  state?: string
}): Promise<AgentWithState[]> {
  const where: Prisma.AgentWhereInput = {}
  if (filters?.mode) where.mode = filters.mode
  if (filters?.state) where.state = filters.state as Agent['state']

  const agents = await prisma.agent.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      mcpConfigs: true,
      repos: true,
    },
  })

  const stateMap: Record<string, Agent['state']> = {
    idle: 'IDLE',
    running: 'WORKING',
    auth_error: 'ERROR',
    cloning_repo: 'WORKING',
  }

  const agentsWithState: AgentWithState[] = await Promise.all(
    agents.map(async (agent) => {
      try {
        const redisState = await getRedisAgentState(agent.id)

        // Sync DB state from Redis if agent is stuck in STARTING
        const daemonState = redisState?.state
        if (daemonState && agent.state === 'STARTING') {
          const mappedState = stateMap[daemonState]
          if (mappedState) {
            await prisma.agent.update({
              where: { id: agent.id },
              data: { state: mappedState },
            })
            return { ...agent, state: mappedState, redisState }
          }
        }

        return { ...agent, redisState }
      } catch {
        return { ...agent, redisState: {} }
      }
    })
  )

  return agentsWithState
}

export async function getAgent(id: string): Promise<AgentWithState | null> {
  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      mcpConfigs: true,
      repos: true,
      sessions: { orderBy: { createdAt: 'desc' }, take: 5 },
      server: true,
    },
  })

  if (!agent) return null

  try {
    const redisState = await getRedisAgentState(id)
    const updates: Partial<Agent> = {}
    let needsDbUpdate = false

    // Sync DB state from Redis if daemon has reported a different state
    // This fixes agents stuck in STARTING when the daemon has already moved to IDLE
    const daemonState = redisState?.state
    if (daemonState && agent.state === 'STARTING') {
      const stateMap: Record<string, Agent['state']> = {
        idle: 'IDLE',
        running: 'WORKING',
        auth_error: 'ERROR',
        cloning_repo: 'WORKING',
      }
      const mappedState = stateMap[daemonState]
      if (mappedState) {
        updates.state = mappedState
        needsDbUpdate = true
      }
    }

    // If VNC URL is missing but container exists, try to look it up
    if (!agent.vncUrl && agent.containerId && agent.mode === 'CONTAINER') {
      try {
        const info = await getContainer(agent.containerId)
        const ports = info.NetworkSettings.Ports
        const vncBinding = ports?.['6080/tcp']
        if (vncBinding?.[0]?.HostPort) {
          const port = parseInt(vncBinding[0].HostPort, 10)
          const host = process.env.HOST_ADDRESS || 'localhost'
          updates.vncUrl = `http://${host}:${port}/vnc.html`
          updates.vncPort = port
          needsDbUpdate = true
        }
        const healthBinding = ports?.['8080/tcp']
        if (healthBinding?.[0]?.HostPort) {
          updates.healthPort = parseInt(healthBinding[0].HostPort, 10)
          needsDbUpdate = true
        }
      } catch {
        // Container may not be running
      }
    }

    if (needsDbUpdate) {
      await prisma.agent.update({
        where: { id },
        data: updates as Record<string, unknown>,
      })
    }

    return { ...agent, ...updates, redisState }
  } catch {
    return { ...agent, redisState: {} }
  }
}

export async function updateAgent(
  id: string,
  data: {
    name?: string
    apiKey?: string | null
    systemPrompt?: string | null
    config?: Record<string, unknown>
    state?: Agent['state']
  }
): Promise<Agent> {
  const agent = await prisma.agent.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.apiKey !== undefined && { apiKey: data.apiKey }),
      ...(data.systemPrompt !== undefined && { systemPrompt: data.systemPrompt }),
      ...(data.config !== undefined && { config: data.config as Prisma.InputJsonValue }),
      ...(data.state !== undefined && { state: data.state }),
    },
  })

  if (data.systemPrompt) {
    await setSystemPrompt(id, data.systemPrompt)
  }

  return agent
}

export async function deleteAgent(id: string): Promise<void> {
  const agent = await prisma.agent.findUnique({ where: { id } })
  if (!agent) throw new Error('Agent not found')

  if (agent.containerId) {
    try {
      await stopContainer(agent.containerId)
    } catch {
      // Container may already be stopped
    }
    try {
      await removeContainer(agent.containerId)
    } catch {
      // Container may already be removed
    }
  }

  await prisma.agent.delete({ where: { id } })
}

export async function getAgentState(
  id: string
): Promise<Record<string, string>> {
  return getRedisAgentState(id)
}

export async function sendCommand(
  id: string,
  type: string,
  parameters?: Record<string, unknown>
): Promise<void> {
  await publishCommand(id, { type, parameters })
}

export async function sendTask(id: string, task: string): Promise<void> {
  await sendCommand(id, 'send_task', { task })
}

export async function stopTask(id: string): Promise<void> {
  await sendCommand(id, 'stop_task')
}

export async function getMessages(
  id: string,
  cursor?: string,
  limit: number = 50,
  sessionId?: string
): Promise<{
  messages: Awaited<ReturnType<typeof prisma.chatMessage.findMany>>
  nextCursor: string | null
}> {
  const where: Prisma.ChatMessageWhereInput = { agentId: id }
  if (cursor) {
    where.timestamp = { lt: new Date(cursor) }
  }
  if (sessionId) {
    where.sessionId = sessionId
  }

  const messages = await prisma.chatMessage.findMany({
    where,
    orderBy: { timestamp: 'desc' },
    take: limit + 1,
  })

  let nextCursor: string | null = null
  if (messages.length > limit) {
    const last = messages.pop()!
    nextCursor = last.timestamp.toISOString()
  }

  return { messages: messages.reverse(), nextCursor }
}

export async function saveMessage(
  agentId: string,
  role: string,
  content: string,
  metadata?: Record<string, unknown>,
  sessionId?: string
): Promise<Awaited<ReturnType<typeof prisma.chatMessage.create>>> {
  return prisma.chatMessage.create({
    data: {
      agentId,
      role,
      content,
      metadata: (metadata || {}) as Prisma.InputJsonValue,
      sessionId: sessionId || null,
    },
  })
}

import {
  createAgentContainer,
  startContainer,
  getContainer,
  getContainerStats as getDockerStats,
  type AgentContainerConfig,
  type ContainerStats,
} from '@/lib/docker'
import type { Agent } from '@prisma/client'

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6381'
const DEFAULT_IMAGE = process.env.AGENT_IMAGE || 'pe-v2-agent:latest'
const HOST = process.env.HOST_ADDRESS || 'localhost'

export async function createContainerAgent(
  agent: Agent,
  apiKey: string
): Promise<string> {
  const config: AgentContainerConfig = {
    name: `pe-agent-${agent.id}`,
    image: DEFAULT_IMAGE,
    apiKey,
    redisUrl: REDIS_URL,
    agentId: agent.id,
    runtime: process.env.SYSBOX_RUNTIME ? 'sysbox-runc' : undefined,
  }

  const containerId = await createAgentContainer(config)
  await startContainer(containerId)
  return containerId
}

export async function getVncUrl(containerId: string): Promise<string | null> {
  try {
    const info = await getContainer(containerId)
    const portBindings = info.NetworkSettings.Ports
    const vncBinding = portBindings?.['6080/tcp']
    if (vncBinding && vncBinding.length > 0) {
      const port = vncBinding[0].HostPort
      return `http://${HOST}:${port}/vnc.html`
    }
    return null
  } catch {
    return null
  }
}

export async function getHealthUrl(containerId: string): Promise<string | null> {
  try {
    const info = await getContainer(containerId)
    const portBindings = info.NetworkSettings.Ports
    const healthBinding = portBindings?.['8080/tcp']
    if (healthBinding && healthBinding.length > 0) {
      const port = healthBinding[0].HostPort
      return `http://${HOST}:${port}/health`
    }
    return null
  } catch {
    return null
  }
}

export async function checkHealth(containerId: string): Promise<boolean> {
  const url = await getHealthUrl(containerId)
  if (!url) return false

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000),
    })
    return response.ok
  } catch {
    return false
  }
}

export type AgentContainerState =
  | 'running'
  | 'stopped'
  | 'restarting'
  | 'paused'
  | 'dead'
  | 'unknown'

export async function getContainerState(
  containerId: string
): Promise<AgentContainerState> {
  try {
    const info = await getContainer(containerId)
    const state = info.State.Status
    switch (state) {
      case 'running':
        return 'running'
      case 'exited':
      case 'created':
        return 'stopped'
      case 'restarting':
        return 'restarting'
      case 'paused':
        return 'paused'
      case 'dead':
        return 'dead'
      default:
        return 'unknown'
    }
  } catch {
    return 'unknown'
  }
}

export async function getContainerStatsForAgent(
  containerId: string
): Promise<ContainerStats | null> {
  try {
    return await getDockerStats(containerId)
  } catch {
    return null
  }
}

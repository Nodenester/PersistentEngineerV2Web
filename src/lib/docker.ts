import Docker from 'dockerode'
import path from 'path'

const DEFAULT_NETWORK = 'pe-v2-network'

function getDockerSocket(): string {
  if (process.env.DOCKER_SOCKET_PATH) {
    return process.env.DOCKER_SOCKET_PATH
  }
  return process.platform === 'win32'
    ? '//./pipe/docker_engine'
    : '/var/run/docker.sock'
}

const docker = new Docker({ socketPath: getDockerSocket() })

export interface AgentContainerConfig {
  name: string
  image: string
  apiKey?: string
  redisUrl: string
  agentId: string
  agentName?: string
  runtime?: string
  networkMode?: string
  authMode?: 'subscription' | 'apikey'
}

export interface ContainerInfo {
  id: string
  name: string
  image: string
  state: string
  status: string
  ports: Array<{ private: number; public: number; type: string }>
  created: number
}

export interface ContainerStats {
  cpuPercent: number
  memoryUsageMb: number
  memoryLimitMb: number
  memoryPercent: number
  networkRxMb: number
  networkTxMb: number
}

function parseContainerInfo(container: Docker.ContainerInfo): ContainerInfo {
  return {
    id: container.Id,
    name: container.Names[0]?.replace(/^\//, '') || '',
    image: container.Image,
    state: container.State,
    status: container.Status,
    ports: (container.Ports || []).map((p) => ({
      private: p.PrivatePort,
      public: p.PublicPort,
      type: p.Type,
    })),
    created: container.Created,
  }
}

export async function listContainers(
  prefix?: string
): Promise<ContainerInfo[]> {
  const containers = await docker.listContainers({ all: true })
  let filtered = containers
  if (prefix) {
    filtered = containers.filter((c) =>
      c.Names.some((n) => n.replace(/^\//, '').startsWith(prefix))
    )
  }
  return filtered.map(parseContainerInfo)
}

export async function getContainer(
  id: string
): Promise<Docker.ContainerInspectInfo> {
  const container = docker.getContainer(id)
  return container.inspect()
}

export async function createAgentContainer(
  config: AgentContainerConfig
): Promise<string> {
  await ensureNetwork(config.networkMode || DEFAULT_NETWORK)

  const binds = [
    process.platform === 'win32'
      ? '//./pipe/docker_engine://./pipe/docker_engine'
      : '/var/run/docker.sock:/var/run/docker.sock',
  ]

  // Mount Claude credentials when using subscription auth
  if (config.authMode === 'subscription' || !config.apiKey) {
    const homeDir = process.env.USERPROFILE || process.env.HOME || ''
    if (homeDir) {
      const claudeDir = path.join(homeDir, '.claude').replace(/\\/g, '/')
      binds.push(`${claudeDir}:/claude-credentials:ro`)
    }
  }

  const env = [
    `AGENT_ID=${config.agentId}`,
    `AGENT_NAME=${config.agentName || config.name}`,
    `REDIS_URL=${config.redisUrl}`,
  ]
  if (config.authMode === 'apikey' && config.apiKey) {
    env.push(`API_KEY=${config.apiKey}`)
  }

  const containerConfig: Docker.ContainerCreateOptions = {
    name: config.name,
    Image: config.image,
    Env: env,
    ExposedPorts: {
      '5900/tcp': {},
      '6080/tcp': {},
      '8080/tcp': {},
    },
    HostConfig: {
      PortBindings: {
        '5900/tcp': [{ HostPort: '0' }],
        '6080/tcp': [{ HostPort: '0' }],
        '8080/tcp': [{ HostPort: '0' }],
      },
      Binds: binds,
      NetworkMode: config.networkMode || DEFAULT_NETWORK,
      ...(config.runtime ? { Runtime: config.runtime } : {}),
    },
  }

  const container = await docker.createContainer(containerConfig)
  return container.id
}

export async function startContainer(id: string): Promise<void> {
  const container = docker.getContainer(id)
  await container.start()
}

export async function stopContainer(id: string): Promise<void> {
  const container = docker.getContainer(id)
  await container.stop({ t: 10 })
}

export async function removeContainer(id: string): Promise<void> {
  const container = docker.getContainer(id)
  await container.remove({ force: true })
}

export async function restartContainer(id: string): Promise<void> {
  const container = docker.getContainer(id)
  await container.restart({ t: 10 })
}

export async function getContainerLogs(
  id: string,
  tail: number = 100
): Promise<string> {
  const container = docker.getContainer(id)
  const logs = await container.logs({
    stdout: true,
    stderr: true,
    tail,
    follow: false,
  })
  return logs.toString()
}

export async function getContainerStats(
  id: string
): Promise<ContainerStats> {
  const container = docker.getContainer(id)
  const stats = (await container.stats({ stream: false })) as Docker.ContainerStats

  // CPU calculation
  const cpuDelta =
    stats.cpu_stats.cpu_usage.total_usage -
    stats.precpu_stats.cpu_usage.total_usage
  const systemDelta =
    stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage
  const numCpus = stats.cpu_stats.online_cpus || 1
  const cpuPercent =
    systemDelta > 0 ? (cpuDelta / systemDelta) * numCpus * 100 : 0

  // Memory
  const memUsage = stats.memory_stats.usage || 0
  const memLimit = stats.memory_stats.limit || 1

  // Network
  let rxBytes = 0
  let txBytes = 0
  if (stats.networks) {
    for (const iface of Object.values(stats.networks)) {
      rxBytes += iface.rx_bytes
      txBytes += iface.tx_bytes
    }
  }

  return {
    cpuPercent: Math.round(cpuPercent * 100) / 100,
    memoryUsageMb: Math.round((memUsage / 1024 / 1024) * 100) / 100,
    memoryLimitMb: Math.round((memLimit / 1024 / 1024) * 100) / 100,
    memoryPercent: Math.round((memUsage / memLimit) * 10000) / 100,
    networkRxMb: Math.round((rxBytes / 1024 / 1024) * 100) / 100,
    networkTxMb: Math.round((txBytes / 1024 / 1024) * 100) / 100,
  }
}

export async function ensureNetwork(name: string): Promise<void> {
  try {
    const network = docker.getNetwork(name)
    await network.inspect()
  } catch {
    await docker.createNetwork({
      Name: name,
      Driver: 'bridge',
    })
  }
}

export async function buildImage(
  dockerfilePath: string,
  tag: string
): Promise<void> {
  const stream = await docker.buildImage(dockerfilePath, { t: tag })
  await new Promise<void>((resolve, reject) => {
    docker.modem.followProgress(
      stream as NodeJS.ReadableStream,
      (err: Error | null) => {
        if (err) reject(err)
        else resolve()
      }
    )
  })
}

import Redis from 'ioredis'

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6381'

let client: Redis | null = null
let subscriber: Redis | null = null

export function getRedisClient(): Redis {
  if (!client) {
    client = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 200, 2000)
        return delay
      },
    })
    client.on('error', (err) => {
      console.error('[Redis Client] Error:', err.message)
    })
  }
  return client
}

export function getRedisSubscriber(): Redis {
  if (!subscriber) {
    subscriber = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 200, 2000)
        return delay
      },
    })
    subscriber.on('error', (err) => {
      console.error('[Redis Subscriber] Error:', err.message)
    })
  }
  return subscriber
}

export async function publishCommand(
  agentId: string,
  command: { type: string; parameters?: Record<string, unknown> }
): Promise<void> {
  const redis = getRedisClient()
  const channel = `agent:${agentId}:commands`
  await redis.publish(channel, JSON.stringify(command))
}

export async function getAgentState(
  agentId: string
): Promise<Record<string, string>> {
  const redis = getRedisClient()
  // The daemon stores state as a JSON string via SET, not a hash via HSET
  const raw = await redis.get(`agent:${agentId}:state`)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    // Flatten to Record<string, string> for compatibility
    const result: Record<string, string> = {}
    for (const [key, value] of Object.entries(parsed)) {
      result[key] = typeof value === 'string' ? value : JSON.stringify(value)
    }
    return result
  } catch {
    return {}
  }
}

export async function setSystemPrompt(
  agentId: string,
  prompt: string
): Promise<void> {
  const redis = getRedisClient()
  await redis.set(`agent:${agentId}:system_prompt`, prompt)
}

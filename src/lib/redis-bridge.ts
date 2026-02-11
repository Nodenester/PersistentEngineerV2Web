import { getRedisSubscriber } from './redis'
import type Redis from 'ioredis'

export type AgentChannel = 'commands' | 'events' | 'state' | 'system_prompt' | 'cli_output'

export interface AgentMessage {
  agentId: string
  channel: AgentChannel
  data: unknown
}

type MessageHandler = (message: AgentMessage) => void

const CHANNEL_NAMES: AgentChannel[] = [
  'commands',
  'events',
  'state',
  'system_prompt',
  'cli_output',
]

class RedisBridge {
  private subscriber: Redis | null = null
  private handlers: Set<MessageHandler> = new Set()
  private subscribedAgents: Map<string, string[]> = new Map()

  private getSubscriber(): Redis {
    if (!this.subscriber) {
      this.subscriber = getRedisSubscriber()
      this.subscriber.on('message', (channel: string, message: string) => {
        this.handleMessage(channel, message)
      })
    }
    return this.subscriber
  }

  private handleMessage(channel: string, raw: string): void {
    // Channel format: agent:{id}:{channelName}
    const parts = channel.split(':')
    if (parts.length < 3 || parts[0] !== 'agent') return

    const agentId = parts[1]
    const channelName = parts.slice(2).join(':') as AgentChannel

    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      data = raw
    }

    const message: AgentMessage = { agentId, channel: channelName, data }
    for (const handler of this.handlers) {
      try {
        handler(message)
      } catch (err) {
        console.error('[RedisBridge] Handler error:', err)
      }
    }
  }

  async subscribeToAgent(
    agentId: string,
    channels: AgentChannel[] = CHANNEL_NAMES
  ): Promise<void> {
    const sub = this.getSubscriber()
    const channelKeys = channels.map((c) => `agent:${agentId}:${c}`)
    if (channelKeys.length > 0) {
      await sub.subscribe(...channelKeys)
    }
    this.subscribedAgents.set(agentId, channelKeys)
  }

  async unsubscribeFromAgent(agentId: string): Promise<void> {
    const channelKeys = this.subscribedAgents.get(agentId)
    if (!channelKeys || channelKeys.length === 0) return

    const sub = this.getSubscriber()
    await sub.unsubscribe(...channelKeys)
    this.subscribedAgents.delete(agentId)
  }

  onMessage(handler: MessageHandler): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  getSubscribedAgents(): string[] {
    return Array.from(this.subscribedAgents.keys())
  }
}

export const redisBridge = new RedisBridge()

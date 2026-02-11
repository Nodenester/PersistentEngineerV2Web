import { WebSocketServer, WebSocket } from 'ws';
import Redis from 'ioredis';

interface ClientSubscription {
  ws: WebSocket;
  channels: Set<string>;
}

interface WSMessage {
  type: 'subscribe' | 'unsubscribe' | 'ping';
  channels?: string[];
}

interface WSOutMessage {
  type: 'message' | 'subscribed' | 'unsubscribed' | 'pong' | 'error';
  channel?: string;
  data?: any;
  channels?: string[];
}

interface WSServerOptions {
  port?: number;
  redisUrl?: string;
}

interface WSServerHandle {
  close: () => void;
}

export function createWSServer(options: WSServerOptions = {}): WSServerHandle {
  const port = options.port ?? parseInt(process.env.WS_PORT || '3001', 10);
  const redisUrl = options.redisUrl ?? process.env.REDIS_URL ?? 'redis://localhost:6381';

  const wss = new WebSocketServer({ port });
  const redisSub = new Redis(redisUrl);

  // Track subscriptions per client
  const clientSubs = new Map<WebSocket, Set<string>>();
  // Reference counting for Redis channel subscriptions
  const channelRefCount = new Map<string, number>();

  // CLI output buffering: channel -> buffered lines
  const cliBuffers = new Map<string, any[]>();
  let cliFlushTimer: ReturnType<typeof setInterval> | null = null;

  function send(ws: WebSocket, msg: WSOutMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function addChannelRef(channel: string) {
    const count = channelRefCount.get(channel) || 0;
    channelRefCount.set(channel, count + 1);
    if (count === 0) {
      redisSub.subscribe(channel).catch((err) => {
        console.error(`Failed to subscribe to Redis channel ${channel}:`, err.message);
      });
    }
  }

  function removeChannelRef(channel: string) {
    const count = channelRefCount.get(channel) || 0;
    if (count <= 1) {
      channelRefCount.delete(channel);
      redisSub.unsubscribe(channel).catch((err) => {
        console.error(`Failed to unsubscribe from Redis channel ${channel}:`, err.message);
      });
    } else {
      channelRefCount.set(channel, count - 1);
    }
  }

  function cleanupClient(ws: WebSocket) {
    const channels = clientSubs.get(ws);
    if (channels) {
      for (const channel of channels) {
        removeChannelRef(channel);
      }
      clientSubs.delete(ws);
    }
  }

  // CLI output flush timer: batch rapid terminal output every 100ms
  cliFlushTimer = setInterval(() => {
    for (const [channel, lines] of cliBuffers) {
      if (lines.length === 0) continue;
      const batch = lines.splice(0, lines.length);
      const msg: WSOutMessage = {
        type: 'message',
        channel,
        data: { lines: batch },
      };
      for (const [ws, channels] of clientSubs) {
        if (channels.has(channel)) {
          send(ws, msg);
        }
      }
    }
  }, 100);

  // Redis message handler
  redisSub.on('message', (channel: string, message: string) => {
    let parsed: any;
    try {
      parsed = JSON.parse(message);
    } catch {
      parsed = message;
    }

    // Buffer CLI output channels
    if (channel.endsWith(':cli_output')) {
      if (!cliBuffers.has(channel)) {
        cliBuffers.set(channel, []);
      }
      cliBuffers.get(channel)!.push(parsed);
      return;
    }

    // Forward non-CLI messages immediately
    const msg: WSOutMessage = { type: 'message', channel, data: parsed };
    for (const [ws, channels] of clientSubs) {
      if (channels.has(channel)) {
        send(ws, msg);
      }
    }
  });

  // Heartbeat: ping every 30s, disconnect after 60s with no pong
  const aliveMap = new Map<WebSocket, boolean>();

  const heartbeatInterval = setInterval(() => {
    for (const [ws] of clientSubs) {
      if (aliveMap.get(ws) === false) {
        console.log('Client heartbeat timeout, disconnecting');
        ws.terminate();
        continue;
      }
      aliveMap.set(ws, false);
      ws.ping();
    }
  }, 30_000);

  wss.on('connection', (ws: WebSocket, req) => {
    const addr = req.socket.remoteAddress ?? 'unknown';
    console.log(`Client connected: ${addr}`);
    clientSubs.set(ws, new Set());
    aliveMap.set(ws, true);

    ws.on('pong', () => {
      aliveMap.set(ws, true);
    });

    ws.on('message', (raw: Buffer | string) => {
      let msg: WSMessage;
      try {
        msg = JSON.parse(typeof raw === 'string' ? raw : raw.toString());
      } catch {
        send(ws, { type: 'error', data: 'Invalid JSON' });
        return;
      }

      const channels = clientSubs.get(ws)!;

      switch (msg.type) {
        case 'subscribe': {
          const toSub = msg.channels ?? [];
          for (const ch of toSub) {
            if (!channels.has(ch)) {
              channels.add(ch);
              addChannelRef(ch);
            }
          }
          console.log(`Client ${addr} subscribed to: ${toSub.join(', ')}`);
          send(ws, { type: 'subscribed', channels: toSub });
          break;
        }

        case 'unsubscribe': {
          const toUnsub = msg.channels ?? [];
          for (const ch of toUnsub) {
            if (channels.has(ch)) {
              channels.delete(ch);
              removeChannelRef(ch);
            }
          }
          console.log(`Client ${addr} unsubscribed from: ${toUnsub.join(', ')}`);
          send(ws, { type: 'unsubscribed', channels: toUnsub });
          break;
        }

        case 'ping': {
          send(ws, { type: 'pong' });
          break;
        }

        default:
          send(ws, { type: 'error', data: `Unknown message type: ${(msg as any).type}` });
      }
    });

    ws.on('close', () => {
      console.log(`Client disconnected: ${addr}`);
      cleanupClient(ws);
      aliveMap.delete(ws);
    });

    ws.on('error', (err) => {
      console.error(`WebSocket error from ${addr}:`, err.message);
      cleanupClient(ws);
      aliveMap.delete(ws);
    });
  });

  console.log(`WebSocket bridge server listening on port ${port}`);

  function close() {
    console.log('Closing WebSocket bridge server...');
    if (cliFlushTimer) clearInterval(cliFlushTimer);
    clearInterval(heartbeatInterval);
    for (const [ws] of clientSubs) {
      ws.terminate();
    }
    clientSubs.clear();
    channelRefCount.clear();
    cliBuffers.clear();
    aliveMap.clear();
    wss.close();
    redisSub.disconnect();
    console.log('WebSocket bridge server closed');
  }

  return { close };
}

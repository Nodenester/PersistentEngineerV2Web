'use client';
import { useEffect, useRef, useCallback, useState } from 'react';

interface UseWebSocketOptions {
  url?: string;
  channels?: string[];
  onMessage?: (channel: string, data: any) => void;
  autoReconnect?: boolean;
  reconnectInterval?: number;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  subscribe: (channels: string[]) => void;
  unsubscribe: (channels: string[]) => void;
  lastMessage: { channel: string; data: any } | null;
}

export function useWebSocket(options: UseWebSocketOptions = {}): UseWebSocketReturn {
  const {
    url,
    channels = [],
    onMessage,
    autoReconnect = true,
    reconnectInterval = 1000,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<{ channel: string; data: any } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);
  const channelsRef = useRef(channels);
  const onMessageRef = useRef(onMessage);

  // Keep refs in sync
  channelsRef.current = channels;
  onMessageRef.current = onMessage;

  const getUrl = useCallback(() => {
    if (url) return url;
    if (typeof window !== 'undefined') {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${protocol}//${window.location.hostname}:3001`;
    }
    return 'ws://localhost:3001';
  }, [url]);

  const sendJson = useCallback((msg: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const subscribe = useCallback((chs: string[]) => {
    sendJson({ type: 'subscribe', channels: chs });
  }, [sendJson]);

  const unsubscribe = useCallback((chs: string[]) => {
    sendJson({ type: 'unsubscribe', channels: chs });
  }, [sendJson]);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const wsUrl = getUrl();
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      setIsConnected(true);
      reconnectAttemptRef.current = 0;

      // Auto-subscribe to initial channels
      if (channelsRef.current.length > 0) {
        sendJson({ type: 'subscribe', channels: channelsRef.current });
      }

      // Start keepalive ping every 25s
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      pingTimerRef.current = setInterval(() => {
        sendJson({ type: 'ping' });
      }, 25_000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'message' && msg.channel) {
          setLastMessage({ channel: msg.channel, data: msg.data });
          onMessageRef.current?.(msg.channel, msg.data);
        }
      } catch {
        // Ignore unparseable messages
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      if (pingTimerRef.current) {
        clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }

      if (autoReconnect && mountedRef.current) {
        const attempt = reconnectAttemptRef.current;
        const delay = Math.min(reconnectInterval * Math.pow(2, attempt), 30_000);
        reconnectAttemptRef.current = attempt + 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = () => {
      // onclose will fire after onerror, reconnect handled there
    };
  }, [getUrl, sendJson, autoReconnect, reconnectInterval]);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null; // Prevent reconnect on intentional close
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  // Re-subscribe when channels prop changes
  useEffect(() => {
    if (isConnected && channels.length > 0) {
      subscribe(channels);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, JSON.stringify(channels)]);

  return { isConnected, subscribe, unsubscribe, lastMessage };
}

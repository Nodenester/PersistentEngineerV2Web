'use client';
import { useState, useCallback, useRef } from 'react';
import { useWebSocket } from './use-websocket';

interface AgentEvent {
  type: string;
  data: any;
  timestamp: number;
}

interface UseAgentEventsReturn {
  events: AgentEvent[];
  cliLines: string[];
  agentState: string;
  credentialWarning: boolean;
  isConnected: boolean;
}

const MAX_CLI_LINES = 10_000;
const MAX_EVENTS = 1_000;

export function useAgentEvents(agentId: string): UseAgentEventsReturn {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [cliLines, setCliLines] = useState<string[]>([]);
  const [agentState, setAgentState] = useState<string>('unknown');
  const [credentialWarning, setCredentialWarning] = useState(false);

  const cliLinesRef = useRef(cliLines);
  cliLinesRef.current = cliLines;

  const channels = agentId
    ? [
        `agent:${agentId}:events`,
        `agent:${agentId}:cli_output`,
        `agent:${agentId}:state`,
      ]
    : [];

  const handleMessage = useCallback(
    (channel: string, data: any) => {
      const suffix = channel.split(':').pop();

      switch (suffix) {
        case 'events': {
          const event: AgentEvent = {
            type: data?.type ?? 'unknown',
            data,
            timestamp: data?.timestamp ?? Date.now(),
          };
          setEvents((prev) => {
            const next = [...prev, event];
            return next.length > MAX_EVENTS ? next.slice(-MAX_EVENTS) : next;
          });

          // Track state_change events
          // The daemon publishes: { type: 'state_change', data: { state: '...' } }
          // So state can be at data.state (flat) or data.data.state (nested)
          if (data?.type === 'state_change') {
            const state = data?.state || data?.data?.state;
            if (state) setAgentState(state);
          }

          // Track credential events
          if (data?.type === 'credential_expired') {
            setCredentialWarning(true);
          }
          if (data?.type === 'credential_refreshed') {
            setCredentialWarning(false);
          }
          break;
        }

        case 'cli_output': {
          // data may be { lines: [...] } (batched) or a single line
          const newLines: string[] = Array.isArray(data?.lines)
            ? data.lines.map((l: any) => (typeof l === 'string' ? l : JSON.stringify(l)))
            : [typeof data === 'string' ? data : JSON.stringify(data)];

          setCliLines((prev) => {
            const combined = [...prev, ...newLines];
            return combined.length > MAX_CLI_LINES
              ? combined.slice(-MAX_CLI_LINES)
              : combined;
          });
          break;
        }

        case 'state': {
          const state = typeof data === 'string' ? data : data?.state;
          if (state) setAgentState(state);
          break;
        }
      }
    },
    [],
  );

  const { isConnected } = useWebSocket({
    channels,
    onMessage: handleMessage,
  });

  return { events, cliLines, agentState, credentialWarning, isConnected };
}

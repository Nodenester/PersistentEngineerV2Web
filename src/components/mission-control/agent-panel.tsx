'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Monitor, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { useAgentEvents } from '@/hooks/use-agent-events'

interface AgentPanelProps {
  agentId: string
  agentName: string
  agentState: string
  onClose: () => void
}

const STATE_COLORS: Record<string, string> = {
  RUNNING: 'bg-emerald-500',
  IDLE: 'bg-blue-500',
  STARTING: 'bg-amber-500',
  STOPPING: 'bg-amber-500',
  ERROR: 'bg-red-500',
  OFFLINE: 'bg-zinc-500',
  unknown: 'bg-zinc-500',
}

export function AgentPanel({ agentId, agentName, agentState: initialState, onClose }: AgentPanelProps) {
  const [mode, setMode] = useState<'terminal' | 'chat'>('terminal')
  const { cliLines, events, agentState: liveState } = useAgentEvents(agentId)
  const bottomRef = useRef<HTMLDivElement>(null)

  const displayState = liveState !== 'unknown' ? liveState : initialState

  // Auto-scroll to bottom when new content arrives
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [cliLines.length, events.length])

  const chatMessages = events.filter(
    (e) => e.data?.type === 'message' || e.data?.role
  )

  return (
    <div className="flex flex-col min-w-[300px] min-h-[200px] h-full border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`size-2 rounded-full shrink-0 ${STATE_COLORS[displayState] || STATE_COLORS.unknown}`} />
          <span className="text-sm font-medium text-zinc-50 truncate">{agentName}</span>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
            {displayState}
          </Badge>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setMode(mode === 'terminal' ? 'chat' : 'terminal')}
            title={mode === 'terminal' ? 'Switch to chat' : 'Switch to terminal'}
          >
            {mode === 'terminal' ? <MessageSquare className="size-3" /> : <Monitor className="size-3" />}
          </Button>
          <Button variant="ghost" size="icon-xs" onClick={onClose} title="Close panel">
            <X className="size-3" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {mode === 'terminal' ? (
            <div className="font-mono text-xs text-zinc-300 whitespace-pre-wrap break-all space-y-0.5">
              {cliLines.length === 0 && (
                <p className="text-zinc-500 italic">Waiting for terminal output...</p>
              )}
              {cliLines.map((line, i) => (
                <div key={i} className="leading-relaxed">
                  {stripAnsi(line)}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              {chatMessages.length === 0 && (
                <p className="text-zinc-500 italic text-xs">No messages yet...</p>
              )}
              {chatMessages.map((msg, i) => {
                const role = msg.data?.role || 'system'
                const content = msg.data?.content || msg.data?.text || JSON.stringify(msg.data)
                return (
                  <div
                    key={i}
                    className={`rounded-md px-2 py-1.5 text-xs ${
                      role === 'user'
                        ? 'bg-blue-500/10 text-blue-200 border border-blue-500/20'
                        : role === 'assistant'
                        ? 'bg-zinc-800 text-zinc-200'
                        : 'bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <span className="font-medium text-zinc-400 mr-1">{role}:</span>
                    {typeof content === 'string' ? content : JSON.stringify(content)}
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

// Simple ANSI escape code stripper
function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
}

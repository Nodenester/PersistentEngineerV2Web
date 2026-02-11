'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import {
  Plus,
  X,
  Maximize2,
  Minimize2,
  Terminal,
  MessageSquare,
  Monitor,
  Send,
  GripVertical,
  LayoutGrid,
  Rows3,
  Columns3,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAgentEvents } from '@/hooks/use-agent-events'
import { cn } from '@/lib/utils'

interface AgentInfo {
  id: string
  name: string
  state: string
  mode: string
  vncUrl?: string
}

type PanelMode = 'terminal' | 'chat' | 'vnc'
type LayoutMode = 'grid' | 'rows' | 'columns'

const STATE_COLORS: Record<string, string> = {
  IDLE: 'bg-emerald-500',
  WORKING: 'bg-blue-500',
  STARTING: 'bg-amber-500',
  STOPPING: 'bg-amber-500',
  ERROR: 'bg-red-500',
  OFFLINE: 'bg-zinc-600',
}

export default function MissionControlPage() {
  const [agents, setAgents] = useState<AgentInfo[]>([])
  const [visibleIds, setVisibleIds] = useState<string[]>([])
  const [layout, setLayout] = useState<LayoutMode>('grid')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/agents')
      .then((r) => r.json())
      .then((data: AgentInfo[]) => {
        setAgents(data)
        setVisibleIds(data.slice(0, 4).map((a) => a.id))
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const visibleAgents = visibleIds
    .map((id) => agents.find((a) => a.id === id))
    .filter((a): a is AgentInfo => !!a)

  const availableToAdd = agents.filter((a) => !visibleIds.includes(a.id))

  function addAgent(id: string) {
    setVisibleIds((prev) => [...prev, id])
  }

  function removeAgent(id: string) {
    setVisibleIds((prev) => prev.filter((v) => v !== id))
  }

  function addAll() {
    setVisibleIds(agents.map((a) => a.id))
  }

  const gridStyle = (() => {
    const count = visibleAgents.length
    if (layout === 'rows') {
      return { gridTemplateColumns: '1fr', gridAutoRows: `minmax(250px, 1fr)` }
    }
    if (layout === 'columns') {
      return {
        gridTemplateColumns: `repeat(${count}, minmax(350px, 1fr))`,
        gridAutoRows: '1fr',
      }
    }
    // grid
    const cols = count <= 1 ? 1 : count <= 4 ? 2 : count <= 9 ? 3 : 4
    return {
      gridTemplateColumns: `repeat(${cols}, minmax(350px, 1fr))`,
      gridAutoRows: 'minmax(300px, 1fr)',
    }
  })()

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-zinc-500">
        Loading agents...
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-2 -m-6 p-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-1 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-zinc-100">Mission Control</h1>
          <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
            {visibleAgents.length}/{agents.length} agents
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Layout toggle */}
          <div className="flex items-center border border-zinc-700 rounded-md overflow-hidden">
            <button
              onClick={() => setLayout('grid')}
              className={cn('p-1.5 transition-colors', layout === 'grid' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              title="Grid layout"
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              onClick={() => setLayout('rows')}
              className={cn('p-1.5 transition-colors', layout === 'rows' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              title="Rows layout"
            >
              <Rows3 className="size-3.5" />
            </button>
            <button
              onClick={() => setLayout('columns')}
              className={cn('p-1.5 transition-colors', layout === 'columns' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              title="Columns layout"
            >
              <Columns3 className="size-3.5" />
            </button>
          </div>

          {availableToAdd.length > 0 && (
            <>
              <Select onValueChange={addAgent}>
                <SelectTrigger className="w-[160px] h-7 text-xs">
                  <SelectValue placeholder="Add agent..." />
                </SelectTrigger>
                <SelectContent>
                  {availableToAdd.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id}>
                      {agent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {availableToAdd.length > 1 && (
                <Button variant="outline" size="xs" onClick={addAll}>
                  Add All
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Panels grid */}
      {visibleAgents.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-zinc-500">
          <Terminal className="size-10 text-zinc-700" />
          <p className="text-sm">No agents in view. Add agents to monitor them.</p>
          {agents.length > 0 && (
            <Button variant="outline" size="sm" onClick={addAll}>
              <Plus className="size-3.5" />
              Add All Agents
            </Button>
          )}
        </div>
      ) : (
        <div
          className="flex-1 grid gap-2 overflow-auto"
          style={gridStyle}
        >
          {visibleAgents.map((agent) => (
            <MissionPanel
              key={agent.id}
              agent={agent}
              onClose={() => removeAgent(agent.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function MissionPanel({ agent, onClose }: { agent: AgentInfo; onClose: () => void }) {
  const [mode, setMode] = useState<PanelMode>('terminal')
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const { cliLines, events, agentState, isConnected } = useAgentEvents(agent.id)
  const terminalRef = useRef<HTMLDivElement>(null)
  const chatBottomRef = useRef<HTMLDivElement>(null)

  const displayState = agentState !== 'unknown' ? agentState : agent.state

  // Auto-scroll terminal
  useEffect(() => {
    if (mode === 'terminal') {
      terminalRef.current?.scrollTo(0, terminalRef.current.scrollHeight)
    }
  }, [cliLines.length, mode])

  // Auto-scroll chat
  useEffect(() => {
    if (mode === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [events.length, mode])

  const chatMessages = events.filter(
    (e) => e.data?.type === 'message' || e.data?.type === 'claude_output' || e.data?.type === 'assistant_message' || e.data?.role
  )

  const handleSend = async () => {
    const content = chatInput.trim()
    if (!content || sending) return
    setSending(true)
    setChatInput('')
    try {
      await fetch(`/api/agents/${agent.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content }),
      })
      await fetch(`/api/agents/${agent.id}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'task', content }),
      })
    } catch {
      // ignore
    } finally {
      setSending(false)
    }
  }

  const panelClass = maximized
    ? 'fixed inset-3 z-50 bg-zinc-950 border border-zinc-700 rounded-lg shadow-2xl'
    : 'flex flex-col min-w-[350px] min-h-[250px] h-full border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden'

  return (
    <>
      {maximized && <div className="fixed inset-0 z-40 bg-black/60" onClick={() => setMaximized(false)} />}
      <div className={panelClass}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className={cn('size-2 rounded-full shrink-0', STATE_COLORS[displayState] || 'bg-zinc-600', displayState === 'WORKING' && 'animate-pulse')} />
            <span className="text-sm font-medium text-zinc-50 truncate">{agent.name}</span>
            <span className={cn('size-1.5 rounded-full', isConnected ? 'bg-emerald-400' : 'bg-zinc-600')} />
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {/* Mode tabs */}
            <button
              onClick={() => setMode('terminal')}
              className={cn('p-1 rounded transition-colors', mode === 'terminal' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              title="Terminal"
            >
              <Terminal className="size-3" />
            </button>
            <button
              onClick={() => setMode('chat')}
              className={cn('p-1 rounded transition-colors', mode === 'chat' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              title="Chat"
            >
              <MessageSquare className="size-3" />
            </button>
            {agent.mode === 'CONTAINER' && agent.vncUrl && (
              <button
                onClick={() => setMode('vnc')}
                className={cn('p-1 rounded transition-colors', mode === 'vnc' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
                title="VNC Desktop"
              >
                <Monitor className="size-3" />
              </button>
            )}

            <div className="w-px h-3 bg-zinc-700 mx-1" />

            <button
              onClick={() => setMaximized((m) => !m)}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
              title={maximized ? 'Minimize' : 'Maximize'}
            >
              {maximized ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded text-zinc-500 hover:text-red-400 transition-colors"
              title="Remove panel"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {mode === 'terminal' && (
            <div
              ref={terminalRef}
              className="flex-1 overflow-y-auto p-2 font-mono text-xs text-zinc-300 bg-zinc-950"
            >
              {cliLines.length === 0 ? (
                <p className="text-zinc-600 italic">Waiting for terminal output...</p>
              ) : (
                <div className="whitespace-pre-wrap break-all space-y-px">
                  {cliLines.map((line, i) => (
                    <div key={i} className="leading-relaxed hover:bg-zinc-900/50">
                      {stripAnsi(line)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {mode === 'chat' && (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {chatMessages.length === 0 && (
                  <p className="text-zinc-600 text-xs italic text-center pt-4">No messages yet</p>
                )}
                {chatMessages.map((msg, i) => {
                  const role = msg.data?.role || (msg.data?.type === 'claude_output' || msg.data?.type === 'assistant_message' ? 'assistant' : 'system')
                  const content = msg.data?.content || msg.data?.text || (typeof msg.data?.data === 'string' ? msg.data.data : JSON.stringify(msg.data))
                  const isUser = role === 'user'
                  return (
                    <div key={i} className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
                      <div className={cn(
                        'max-w-[85%] rounded-md px-2.5 py-1.5 text-xs',
                        isUser ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-200'
                      )}>
                        <div className="whitespace-pre-wrap break-words">{typeof content === 'string' ? content : JSON.stringify(content)}</div>
                      </div>
                    </div>
                  )
                })}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat input */}
              <div className="border-t border-zinc-800 p-2 shrink-0">
                <div className="flex gap-1.5">
                  <Textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    placeholder="Send a task..."
                    rows={1}
                    className="min-h-7 h-7 resize-none border-zinc-700 bg-zinc-900 text-zinc-50 text-xs py-1.5"
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!chatInput.trim() || sending}
                    size="icon-xs"
                    className="shrink-0 bg-blue-600 hover:bg-blue-700 size-7"
                  >
                    <Send className="size-3" />
                  </Button>
                </div>
              </div>
            </>
          )}

          {mode === 'vnc' && (
            <div className="flex-1 bg-zinc-950">
              {agent.vncUrl ? (
                <iframe
                  src={agent.vncUrl}
                  className="w-full h-full border-0"
                  title={`VNC - ${agent.name}`}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-zinc-600 text-xs">
                  VNC not available
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
}

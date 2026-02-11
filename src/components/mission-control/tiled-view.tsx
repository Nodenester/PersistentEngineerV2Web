'use client'

import { useState, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AgentPanel } from './agent-panel'

interface AgentInfo {
  id: string
  name: string
  state: string
}

interface TiledViewProps {
  agents: AgentInfo[]
}

export function TiledView({ agents }: TiledViewProps) {
  const [visibleIds, setVisibleIds] = useState<string[]>(() =>
    agents.slice(0, 4).map((a) => a.id)
  )
  const [addingAgent, setAddingAgent] = useState(false)

  const visibleAgents = useMemo(
    () =>
      visibleIds
        .map((id) => agents.find((a) => a.id === id))
        .filter((a): a is AgentInfo => a !== undefined),
    [visibleIds, agents]
  )

  const availableToAdd = agents.filter((a) => !visibleIds.includes(a.id))

  const columns = useMemo(() => {
    const count = visibleAgents.length
    if (count <= 1) return 1
    if (count <= 4) return 2
    if (count <= 6) return 3
    return 4
  }, [visibleAgents.length])

  function handleClose(agentId: string) {
    setVisibleIds((prev) => prev.filter((id) => id !== agentId))
  }

  function handleAddAgent(agentId: string) {
    setVisibleIds((prev) => [...prev, agentId])
    setAddingAgent(false)
  }

  if (visibleAgents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-zinc-400">
        <p className="text-lg">No agents in tiled view</p>
        <p className="text-sm">Add agents to monitor them simultaneously</p>
        {availableToAdd.length > 0 && (
          <Select onValueChange={handleAddAgent}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Add an agent..." />
            </SelectTrigger>
            <SelectContent>
              {availableToAdd.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full gap-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between shrink-0 px-1">
        <span className="text-sm text-zinc-400">
          {visibleAgents.length} agent{visibleAgents.length !== 1 ? 's' : ''} visible
        </span>
        <div className="flex items-center gap-2">
          {addingAgent ? (
            <div className="flex items-center gap-2">
              <Select onValueChange={handleAddAgent}>
                <SelectTrigger className="w-[180px] h-7 text-xs">
                  <SelectValue placeholder="Select agent..." />
                </SelectTrigger>
                <SelectContent>
                  {availableToAdd.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id}>
                      {agent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="xs" onClick={() => setAddingAgent(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="xs"
              onClick={() => setAddingAgent(true)}
              disabled={availableToAdd.length === 0}
            >
              <Plus className="size-3" />
              Add Panel
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div
        className="flex-1 grid gap-2 overflow-hidden"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(300px, 1fr))`,
          gridAutoRows: 'minmax(200px, 1fr)',
        }}
      >
        {visibleAgents.map((agent) => (
          <AgentPanel
            key={agent.id}
            agentId={agent.id}
            agentName={agent.name}
            agentState={agent.state}
            onClose={() => handleClose(agent.id)}
          />
        ))}
      </div>
    </div>
  )
}

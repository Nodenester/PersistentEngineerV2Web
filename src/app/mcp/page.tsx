'use client'

import { useState, useEffect } from 'react'
import { Server, Loader2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { McpServerList } from '@/components/mcp/mcp-server-list'
import { McpToolStats } from '@/components/mcp/mcp-tool-stats'
import type { McpServerEntry } from '@/lib/mcp-registry'

interface AgentSummary {
  id: string
  name: string
  state: string
}

export default function McpPage() {
  const [agents, setAgents] = useState<AgentSummary[]>([])
  const [registry, setRegistry] = useState<McpServerEntry[]>([])
  const [selectedAgentId, setSelectedAgentId] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [agentsRes, registryRes] = await Promise.all([
          fetch('/api/agents'),
          fetch('/api/mcp/registry'),
        ])

        if (agentsRes.ok) {
          const agentData = await agentsRes.json()
          setAgents(agentData)
          if (agentData.length > 0 && !selectedAgentId) {
            setSelectedAgentId(agentData[0].id)
          }
        }

        if (registryRes.ok) {
          setRegistry(await registryRes.json())
        }
      } catch (err) {
        console.error('Failed to load MCP page data:', err)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="size-8 animate-spin text-zinc-500" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Server className="size-6 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-zinc-50">MCP Servers</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Configure Model Context Protocol servers for your agents
            </p>
          </div>
        </div>

        {agents.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-400">Agent:</span>
            <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select agent" />
              </SelectTrigger>
              <SelectContent>
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* No agents state */}
      {agents.length === 0 && (
        <div className="text-center py-12 text-zinc-500">
          <p className="text-lg">No agents found</p>
          <p className="text-sm mt-1">Create an agent first to configure MCP servers</p>
        </div>
      )}

      {/* Server list */}
      {selectedAgentId && registry.length > 0 && (
        <McpServerList agentId={selectedAgentId} registry={registry} />
      )}

      <Separator className="bg-zinc-800" />

      {/* Tool stats */}
      <McpToolStats />
    </div>
  )
}

'use client'

import { useState, useEffect, useMemo } from 'react'
import { Server, Loader2, Library, BarChart3, Settings2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { McpServerList } from '@/components/mcp/mcp-server-list'
import { McpToolStats } from '@/components/mcp/mcp-tool-stats'
import { McpLibraryBrowser } from '@/components/mcp/mcp-library-browser'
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
  const [activeTab, setActiveTab] = useState('agent-config')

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

  const stats = useMemo(() => {
    const totalServers = registry.length
    const builtIn = registry.filter((s) => s.isBuiltIn).length
    const defaults = registry.filter((s) => s.isDefault).length
    const totalTools = registry.reduce((sum, s) => sum + s.tools.length, 0)
    const categories = new Set(registry.map((s) => s.category)).size

    return { totalServers, builtIn, defaults, totalTools, categories }
  }, [registry])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="size-8 animate-spin text-zinc-500" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Library className="size-6 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-zinc-50">MCP Tool Library</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Browse, configure, and manage MCP servers and their tools
            </p>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-1.5 text-sm">
          <Server className="size-3.5 text-zinc-500" />
          <span className="text-zinc-400">{stats.totalServers} servers</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <Settings2 className="size-3.5 text-zinc-500" />
          <span className="text-zinc-400">{stats.totalTools} tools</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">
            {stats.builtIn} built-in
          </Badge>
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">
            {stats.defaults} default
          </Badge>
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-500">
            {stats.categories} categories
          </Badge>
        </div>
      </div>

      <Separator className="bg-zinc-800" />

      {/* Main tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="agent-config" className="text-sm">
            <Settings2 className="size-3.5" />
            Agent Configuration
          </TabsTrigger>
          <TabsTrigger value="library" className="text-sm">
            <Library className="size-3.5" />
            Browse Library
          </TabsTrigger>
          <TabsTrigger value="stats" className="text-sm">
            <BarChart3 className="size-3.5" />
            Usage Stats
          </TabsTrigger>
        </TabsList>

        {/* Agent Configuration Tab */}
        <TabsContent value="agent-config" className="mt-6">
          {/* Agent selector */}
          {agents.length > 0 && (
            <div className="flex items-center gap-2 mb-6">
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

          {agents.length === 0 && (
            <div className="text-center py-12 text-zinc-500">
              <p className="text-lg">No agents found</p>
              <p className="text-sm mt-1">Create an agent first to configure MCP servers</p>
            </div>
          )}

          {selectedAgentId && registry.length > 0 && (
            <McpServerList agentId={selectedAgentId} registry={registry} />
          )}
        </TabsContent>

        {/* Library Browser Tab */}
        <TabsContent value="library" className="mt-6">
          <McpLibraryBrowser
            registry={registry}
            enabledServers={[]}
            onAddServer={() => {
              // Switch to agent config tab and prompt to select agent
              if (agents.length > 0) {
                setActiveTab('agent-config')
              }
            }}
            onAddCustomServer={() => {
              if (agents.length > 0) {
                setActiveTab('agent-config')
              }
            }}
          />
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats" className="mt-6">
          <McpToolStats />
        </TabsContent>
      </Tabs>
    </div>
  )
}

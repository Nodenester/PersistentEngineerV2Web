'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Settings2,
  ChevronDown,
  ChevronRight,
  Trash2,
  Search,
  RotateCcw,
  Library,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { McpConfigEditor } from './mcp-config-editor'
import { McpToolManager } from './mcp-tool-manager'
import { McpLibraryBrowser } from './mcp-library-browser'
import type { McpServerEntry } from '@/lib/mcp-registry'
import { MCP_PRESETS } from '@/lib/mcp-presets'

interface McpConfig {
  id: string
  serverName: string
  configJson: Record<string, unknown>
  enabled: boolean
}

interface McpServerListProps {
  agentId: string
  registry: McpServerEntry[]
}

const CATEGORY_COLORS: Record<string, string> = {
  filesystem: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  development: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  automation: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  ai: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  networking: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  database: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  cloud: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  custom: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
}

const CATEGORY_LABELS: Record<string, string> = {
  filesystem: 'File System',
  development: 'Development',
  automation: 'Automation',
  ai: 'AI & Memory',
  networking: 'Networking',
  database: 'Database',
  cloud: 'Cloud',
  custom: 'Custom',
}

export function McpServerList({ agentId, registry }: McpServerListProps) {
  const [configs, setConfigs] = useState<McpConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [editingServer, setEditingServer] = useState<string | null>(null)
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set())
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [showLibrary, setShowLibrary] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<string>('')

  const fetchConfigs = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/mcp`)
      if (res.ok) {
        setConfigs(await res.json())
      }
    } catch (err) {
      console.error('Failed to fetch MCP configs:', err)
    } finally {
      setLoading(false)
    }
  }, [agentId])

  useEffect(() => {
    fetchConfigs()
  }, [fetchConfigs])

  // Auto-expand categories that have enabled servers
  useEffect(() => {
    if (configs.length > 0 && expandedCategories.size === 0) {
      const enabledCategories = new Set<string>()
      for (const config of configs) {
        if (config.enabled) {
          const entry = registry.find((r) => r.name === config.serverName)
          if (entry) enabledCategories.add(entry.category)
        }
      }
      if (enabledCategories.size > 0) {
        setExpandedCategories(enabledCategories)
      }
    }
  }, [configs, registry, expandedCategories.size])

  async function handleToggle(serverName: string, enabled: boolean) {
    const existing = configs.find((c) => c.serverName === serverName)
    const registryEntry = registry.find((r) => r.name === serverName)
    const configJson = existing?.configJson || registryEntry?.defaultConfig || {}

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ serverName, configJson, enabled }]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to toggle MCP server:', err)
    }
  }

  async function handleRemoveCustom(serverName: string) {
    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ serverName, configJson: {}, enabled: false, remove: true }]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to remove custom server:', err)
    }
  }

  async function handleAllowedToolsChange(serverName: string, allowedTools: string[]) {
    const existing = configs.find((c) => c.serverName === serverName)
    const registryEntry = registry.find((r) => r.name === serverName)
    const baseConfig = existing?.configJson || registryEntry?.defaultConfig || {}

    const configJson = { ...baseConfig, allowedTools }

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{
          serverName,
          configJson,
          enabled: existing?.enabled ?? true,
        }]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to update allowed tools:', err)
    }
  }

  async function handleApplyPreset(presetId: string) {
    const preset = MCP_PRESETS.find((p) => p.id === presetId)
    if (!preset) return

    setSelectedPreset(presetId)

    // Build configs for all servers in the preset
    const updates = preset.servers.map((serverName) => {
      const registryEntry = registry.find((r) => r.name === serverName)
      const baseConfig = registryEntry?.defaultConfig || { command: 'npx', args: [] }
      const toolOverride = preset.toolOverrides?.[serverName]

      const configJson = toolOverride
        ? { ...baseConfig, allowedTools: toolOverride.allowedTools }
        : baseConfig

      return { serverName, configJson, enabled: true }
    })

    // Disable servers not in the preset
    const disables = configs
      .filter((c) => c.enabled && !preset.servers.includes(c.serverName))
      .map((c) => ({
        serverName: c.serverName,
        configJson: c.configJson,
        enabled: false,
      }))

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([...updates, ...disables]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to apply preset:', err)
    }
  }

  async function handleResetDefaults() {
    const defaultServers = registry.filter((s) => s.isDefault)

    const updates = defaultServers.map((server) => ({
      serverName: server.name,
      configJson: server.defaultConfig,
      enabled: true,
    }))

    const disables = configs
      .filter((c) => c.enabled && !defaultServers.find((s) => s.name === c.serverName))
      .map((c) => ({
        serverName: c.serverName,
        configJson: c.configJson,
        enabled: false,
      }))

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([...updates, ...disables]),
      })
      await fetchConfigs()
      setSelectedPreset('')
    } catch (err) {
      console.error('Failed to reset defaults:', err)
    }
  }

  async function handleAddFromLibrary(serverName: string) {
    const registryEntry = registry.find((r) => r.name === serverName)
    if (!registryEntry) return

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{
          serverName,
          configJson: registryEntry.defaultConfig,
          enabled: true,
        }]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to add server:', err)
    }
  }

  async function handleAddCustomFromLibrary(name: string, config: Record<string, unknown>) {
    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{
          serverName: name,
          configJson: config,
          enabled: true,
        }]),
      })
      await fetchConfigs()
    } catch (err) {
      console.error('Failed to add custom server:', err)
    }
  }

  function toggleCategory(cat: string) {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  function toggleServerExpand(name: string) {
    setExpandedServers((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  // Group enabled servers by category
  const enabledServersList = useMemo(() => {
    return configs
      .filter((c) => c.enabled)
      .map((c) => {
        const entry = registry.find((r) => r.name === c.serverName)
        return {
          config: c,
          entry: entry || {
            name: c.serverName,
            displayName: c.serverName,
            description: 'Custom MCP server',
            category: 'custom' as const,
            defaultConfig: { command: '', args: [] },
            configSchema: {},
            tools: [],
            isDefault: false,
            isBuiltIn: false,
            tags: [],
          },
        }
      })
  }, [configs, registry])

  const grouped = useMemo(() => {
    const g: Record<string, typeof enabledServersList> = {}
    for (const item of enabledServersList) {
      const cat = item.entry.category
      if (!g[cat]) g[cat] = []
      g[cat].push(item)
    }
    return g
  }, [enabledServersList])

  // Filter by search
  const filteredGrouped = useMemo(() => {
    if (!searchQuery) return grouped
    const q = searchQuery.toLowerCase()
    const result: Record<string, typeof enabledServersList> = {}
    for (const [cat, items] of Object.entries(grouped)) {
      const filtered = items.filter(
        (item) =>
          item.entry.name.toLowerCase().includes(q) ||
          item.entry.displayName.toLowerCase().includes(q) ||
          item.entry.description.toLowerCase().includes(q)
      )
      if (filtered.length > 0) result[cat] = filtered
    }
    return result
  }, [grouped, searchQuery])

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  const enabledCount = configs.filter((c) => c.enabled).length
  const editingEntry = editingServer ? registry.find((r) => r.name === editingServer) : null
  const editingConfig = editingServer ? configs.find((c) => c.serverName === editingServer) : null

  return (
    <>
      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search enabled servers..."
            className="pl-8 h-8 bg-zinc-900 border-zinc-700 text-sm"
          />
        </div>

        {/* Preset selector */}
        <Select value={selectedPreset} onValueChange={handleApplyPreset}>
          <SelectTrigger className="w-[170px] h-8 bg-zinc-900 border-zinc-700 text-sm">
            <SelectValue placeholder="Apply preset..." />
          </SelectTrigger>
          <SelectContent>
            {MCP_PRESETS.map((preset) => (
              <SelectItem key={preset.id} value={preset.id}>
                <div>
                  <span className="text-sm">{preset.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400 shrink-0">
          {enabledCount} active
        </Badge>

        <Button
          variant="outline"
          size="sm"
          onClick={handleResetDefaults}
          className="border-zinc-700 text-zinc-400 shrink-0"
        >
          <RotateCcw className="size-3.5" />
          Defaults
        </Button>

        <Button
          size="sm"
          onClick={() => setShowLibrary(!showLibrary)}
          className={showLibrary ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'}
        >
          <Library className="size-3.5" />
          {showLibrary ? 'Hide Library' : 'Browse Library'}
        </Button>
      </div>

      {/* Currently enabled servers with per-tool management */}
      <div className="space-y-1">
        {Object.entries(filteredGrouped).map(([category, items]) => {
          const isExpanded = expandedCategories.has(category)

          return (
            <div key={category} className="rounded-lg border border-zinc-800 overflow-hidden">
              {/* Category header */}
              <button
                onClick={() => toggleCategory(category)}
                className="flex items-center gap-3 w-full px-3 py-2.5 hover:bg-zinc-800/50 transition-colors text-left"
              >
                {isExpanded ? (
                  <ChevronDown className="size-4 text-zinc-500 shrink-0" />
                ) : (
                  <ChevronRight className="size-4 text-zinc-500 shrink-0" />
                )}
                <span className="text-sm font-medium text-zinc-200 flex-1">
                  {CATEGORY_LABELS[category] || category}
                </span>
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 h-4 border ${CATEGORY_COLORS[category] || ''}`}
                >
                  {items.length}
                </Badge>
              </button>

              {/* Servers in category */}
              {isExpanded && (
                <div className="border-t border-zinc-800">
                  {items.map(({ config, entry }) => {
                    const isServerExpanded = expandedServers.has(entry.name)
                    const isCustom = !registry.find((r) => r.name === entry.name)
                    const allowedTools = (config.configJson as Record<string, unknown>)?.allowedTools as string[] || []
                    const toolCount = entry.tools.length
                    const enabledToolCount = allowedTools.length === 0
                      ? toolCount
                      : allowedTools.filter((t) => t !== '__none__').length

                    return (
                      <div
                        key={entry.name}
                        className="border-b border-zinc-800/50 last:border-b-0"
                      >
                        {/* Server row */}
                        <div className="flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-900/50 transition-colors">
                          {toolCount > 0 && (
                            <button
                              onClick={() => toggleServerExpand(entry.name)}
                              className="shrink-0"
                            >
                              {isServerExpanded ? (
                                <ChevronDown className="size-3.5 text-zinc-500" />
                              ) : (
                                <ChevronRight className="size-3.5 text-zinc-500" />
                              )}
                            </button>
                          )}
                          {toolCount === 0 && <div className="w-3.5 shrink-0" />}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-zinc-100">
                                {entry.displayName}
                              </span>
                              <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                              {toolCount > 0 && (
                                <span className="text-[10px] text-zinc-500">
                                  {enabledToolCount}/{toolCount} tools
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 mt-0.5 truncate">
                              {entry.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => setEditingServer(entry.name)}
                              title="Configure"
                            >
                              <Settings2 className="size-3" />
                            </Button>

                            {isCustom && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-red-400 hover:text-red-300"
                                onClick={() => handleRemoveCustom(entry.name)}
                                title="Remove"
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            )}

                            <Switch
                              checked={true}
                              onCheckedChange={(checked) =>
                                handleToggle(entry.name, checked)
                              }
                            />
                          </div>
                        </div>

                        {/* Expanded tool manager */}
                        {isServerExpanded && entry.tools.length > 0 && (
                          <div className="px-6 py-3 bg-zinc-950/50 border-t border-zinc-800/30">
                            <McpToolManager
                              serverName={entry.name}
                              tools={entry.tools}
                              allowedTools={allowedTools}
                              onAllowedToolsChange={(tools) =>
                                handleAllowedToolsChange(entry.name, tools)
                              }
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {Object.keys(filteredGrouped).length === 0 && !showLibrary && (
        <div className="text-center py-8 text-zinc-500 text-sm">
          {searchQuery
            ? `No enabled servers matching "${searchQuery}"`
            : 'No MCP servers enabled. Browse the library to add some.'}
        </div>
      )}

      {/* Library Browser */}
      {showLibrary && (
        <div className="mt-6 pt-6 border-t border-zinc-800">
          <h3 className="text-lg font-medium text-zinc-100 mb-4">
            MCP Server Library
          </h3>
          <McpLibraryBrowser
            registry={registry}
            enabledServers={configs.filter((c) => c.enabled).map((c) => c.serverName)}
            onAddServer={handleAddFromLibrary}
            onAddCustomServer={handleAddCustomFromLibrary}
          />
        </div>
      )}

      {/* Config editor dialog */}
      {editingEntry ? (
        <McpConfigEditor
          open={editingServer !== null}
          onOpenChange={(open) => !open && setEditingServer(null)}
          serverName={editingEntry.name}
          agentId={agentId}
          currentConfig={editingConfig?.configJson || editingEntry.defaultConfig}
          defaultConfig={editingEntry.defaultConfig}
          enabled={editingConfig?.enabled ?? false}
          onSaved={fetchConfigs}
        />
      ) : editingServer ? (
        <McpConfigEditor
          open={true}
          onOpenChange={(open) => !open && setEditingServer(null)}
          serverName={editingServer}
          agentId={agentId}
          currentConfig={editingConfig?.configJson || {}}
          defaultConfig={{}}
          enabled={editingConfig?.enabled ?? false}
          onSaved={fetchConfigs}
        />
      ) : null}
    </>
  )
}

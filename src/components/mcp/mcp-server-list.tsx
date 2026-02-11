'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Settings2,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Search,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { McpConfigEditor } from './mcp-config-editor'
import type { McpServerEntry } from '@/lib/mcp-registry'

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
  custom: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
}

const CATEGORY_LABELS: Record<string, string> = {
  filesystem: 'File System',
  development: 'Development',
  automation: 'Automation',
  ai: 'AI & Memory',
  networking: 'Networking',
  custom: 'Custom',
}

export function McpServerList({ agentId, registry }: McpServerListProps) {
  const [configs, setConfigs] = useState<McpConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [editingServer, setEditingServer] = useState<string | null>(null)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newServer, setNewServer] = useState({ name: '', command: '', args: '', description: '' })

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

  async function handleAddCustomServer() {
    if (!newServer.name.trim() || !newServer.command.trim()) return

    const configJson = {
      command: newServer.command.trim(),
      args: newServer.args.trim() ? newServer.args.trim().split(/\s+/) : [],
    }

    try {
      await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{
          serverName: newServer.name.trim(),
          configJson,
          enabled: true,
        }]),
      })
      await fetchConfigs()
      setNewServer({ name: '', command: '', args: '', description: '' })
      setAddDialogOpen(false)
    } catch (err) {
      console.error('Failed to add custom server:', err)
    }
  }

  function toggleCategory(cat: string) {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) {
        next.delete(cat)
      } else {
        next.add(cat)
      }
      return next
    })
  }

  // Group by category and filter
  const grouped = registry.reduce<Record<string, McpServerEntry[]>>((acc, entry) => {
    const cat = entry.category
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(entry)
    return acc
  }, {})

  // Add custom servers (configs without registry entries)
  const customConfigs = configs.filter(
    (c) => !registry.find((r) => r.name === c.serverName)
  )
  if (customConfigs.length > 0) {
    grouped['custom'] = customConfigs.map((c) => ({
      name: c.serverName,
      description: `Custom MCP server`,
      category: 'custom' as McpServerEntry['category'],
      defaultConfig: c.configJson,
      configSchema: {},
    }))
  }

  // Filter by search
  const filteredGrouped = searchQuery
    ? Object.fromEntries(
        Object.entries(grouped)
          .map(([cat, servers]) => [
            cat,
            servers.filter(
              (s) =>
                s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.description.toLowerCase().includes(searchQuery.toLowerCase())
            ),
          ])
          .filter(([, servers]) => (servers as McpServerEntry[]).length > 0)
      )
    : grouped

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
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search MCP servers..."
            className="pl-8 h-8 bg-zinc-900 border-zinc-700 text-sm"
          />
        </div>
        <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400 shrink-0">
          {enabledCount} active
        </Badge>
        <Button
          size="sm"
          onClick={() => setAddDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 shrink-0"
        >
          <Plus className="size-3.5" />
          Add Server
        </Button>
      </div>

      {/* Expandable category list */}
      <div className="space-y-1">
        {Object.entries(filteredGrouped).map(([category, servers]) => {
          const isExpanded = expandedCategories.has(category)
          const categoryEnabledCount = (servers as McpServerEntry[]).filter(
            (s) => configs.find((c) => c.serverName === s.name)?.enabled
          ).length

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
                  {categoryEnabledCount}/{(servers as McpServerEntry[]).length}
                </Badge>
              </button>

              {/* Servers in category */}
              {isExpanded && (
                <div className="border-t border-zinc-800">
                  {(servers as McpServerEntry[]).map((server) => {
                    const config = configs.find((c) => c.serverName === server.name)
                    const isEnabled = config?.enabled ?? false
                    const isCustom = category === 'custom'

                    return (
                      <div
                        key={server.name}
                        className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-800/50 last:border-b-0 hover:bg-zinc-900/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-zinc-100">{server.name}</span>
                            {isEnabled && (
                              <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5 truncate">{server.description}</p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setEditingServer(server.name)}
                            title="Configure"
                          >
                            <Settings2 className="size-3" />
                          </Button>

                          {isCustom && (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleRemoveCustom(server.name)}
                              className="text-red-400 hover:text-red-300"
                              title="Remove"
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          )}

                          <Switch
                            checked={isEnabled}
                            onCheckedChange={(checked) => handleToggle(server.name, checked)}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {Object.keys(filteredGrouped).length === 0 && (
        <div className="text-center py-8 text-zinc-500 text-sm">
          {searchQuery ? `No servers matching "${searchQuery}"` : 'No MCP servers available'}
        </div>
      )}

      {/* Explore more link */}
      <div className="mt-4 flex items-center justify-center">
        <a
          href="https://github.com/anthropics/claude-code-plugins"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <ExternalLink className="size-3" />
          Browse Claude Code plugins on GitHub
        </a>
      </div>

      {/* Add custom server dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-700">
          <DialogHeader>
            <DialogTitle>Add Custom MCP Server</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Server Name</label>
              <Input
                value={newServer.name}
                onChange={(e) => setNewServer((p) => ({ ...p, name: e.target.value }))}
                placeholder="my-mcp-server"
                className="bg-zinc-950 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Command</label>
              <Input
                value={newServer.command}
                onChange={(e) => setNewServer((p) => ({ ...p, command: e.target.value }))}
                placeholder="npx"
                className="bg-zinc-950 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Arguments (space-separated)</label>
              <Input
                value={newServer.args}
                onChange={(e) => setNewServer((p) => ({ ...p, args: e.target.value }))}
                placeholder="-y @some/mcp-server"
                className="bg-zinc-950 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">
                Or paste full JSON config
              </label>
              <Textarea
                placeholder='{"command": "npx", "args": ["-y", "@some/mcp-server"]}'
                rows={3}
                className="bg-zinc-950 border-zinc-700 font-mono text-xs"
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value)
                    if (parsed.command) {
                      setNewServer((p) => ({
                        ...p,
                        command: parsed.command,
                        args: Array.isArray(parsed.args) ? parsed.args.join(' ') : '',
                      }))
                    }
                  } catch {
                    // Not valid JSON yet, ignore
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddCustomServer}
              disabled={!newServer.name.trim() || !newServer.command.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="size-3.5" />
              Add Server
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

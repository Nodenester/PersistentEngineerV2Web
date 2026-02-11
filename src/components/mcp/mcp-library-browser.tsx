'use client'

import { useState, useMemo } from 'react'
import {
  Search,
  Plus,
  Package,
  Check,
  FolderOpen,
  Code2,
  GitBranch,
  BookOpen,
  Monitor,
  Globe,
  Brain,
  Sparkles,
  Repeat,
  Hexagon,
  ListOrdered,
  Network,
  Download,
  MessageSquare,
  Database,
  Container,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { McpServerEntry } from '@/lib/mcp-registry'

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FolderOpen,
  Code2,
  GitBranch,
  BookOpen,
  Monitor,
  Globe,
  Brain,
  Sparkles,
  Repeat,
  Hexagon,
  ListOrdered,
  Network,
  Download,
  MessageSquare,
  Database,
  Container,
  Search: Search,
  Github: GitBranch,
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
  all: 'All',
  filesystem: 'File System',
  development: 'Development',
  automation: 'Automation',
  ai: 'AI',
  networking: 'Networking',
  database: 'Database',
  cloud: 'Cloud',
  custom: 'Custom',
}

interface McpLibraryBrowserProps {
  registry: McpServerEntry[]
  enabledServers: string[]
  onAddServer: (serverName: string) => void
  onAddCustomServer: (name: string, config: Record<string, unknown>) => void
}

export function McpLibraryBrowser({
  registry,
  enabledServers,
  onAddServer,
  onAddCustomServer,
}: McpLibraryBrowserProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [customDialogOpen, setCustomDialogOpen] = useState(false)
  const [npmDialogOpen, setNpmDialogOpen] = useState(false)
  const [customServer, setCustomServer] = useState({
    name: '',
    command: '',
    args: '',
    jsonConfig: '',
  })
  const [npmPackage, setNpmPackage] = useState('')

  const categories = useMemo(() => {
    const cats = new Set(registry.map((s) => s.category))
    return ['all', ...Array.from(cats)]
  }, [registry])

  const filteredServers = useMemo(() => {
    let servers = registry

    if (activeCategory !== 'all') {
      servers = servers.filter((s) => s.category === activeCategory)
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      servers = servers.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.displayName.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q))
      )
    }

    return servers
  }, [registry, activeCategory, searchQuery])

  function handleAddCustom() {
    if (!customServer.name.trim() || !customServer.command.trim()) return

    const config: Record<string, unknown> = {
      command: customServer.command.trim(),
      args: customServer.args.trim() ? customServer.args.trim().split(/\s+/) : [],
    }

    onAddCustomServer(customServer.name.trim(), config)
    setCustomServer({ name: '', command: '', args: '', jsonConfig: '' })
    setCustomDialogOpen(false)
  }

  function handleImportNpm() {
    if (!npmPackage.trim()) return

    const pkgName = npmPackage.trim()
    const serverName = pkgName
      .replace(/^@[^/]+\//, '')
      .replace(/^mcp-/, '')
      .replace(/-mcp$/, '')

    const config: Record<string, unknown> = {
      command: 'npx',
      args: ['-y', pkgName],
    }

    onAddCustomServer(serverName, config)
    setNpmPackage('')
    setNpmDialogOpen(false)
  }

  function getIcon(iconName?: string) {
    if (!iconName) return Package
    return ICON_MAP[iconName] || Package
  }

  return (
    <div className="space-y-4">
      {/* Search and actions bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search servers by name, description, or tag..."
            className="pl-8 h-8 bg-zinc-900 border-zinc-700 text-sm"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setNpmDialogOpen(true)}
          className="border-zinc-700 text-zinc-300 shrink-0"
        >
          <Package className="size-3.5" />
          npm
        </Button>
        <Button
          size="sm"
          onClick={() => setCustomDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 shrink-0"
        >
          <Plus className="size-3.5" />
          Custom
        </Button>
      </div>

      {/* Category tabs */}
      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <TabsList className="bg-zinc-900 border border-zinc-800">
          {categories.map((cat) => (
            <TabsTrigger key={cat} value={cat} className="text-xs">
              {CATEGORY_LABELS[cat] || cat}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Server grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredServers.map((server) => {
          const Icon = getIcon(server.icon)
          const isEnabled = enabledServers.includes(server.name)

          return (
            <div
              key={server.name}
              className={`relative rounded-lg border p-4 transition-colors ${
                isEnabled
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0 rounded-md bg-zinc-800 p-2">
                  <Icon className="size-4 text-zinc-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-zinc-100 truncate">
                      {server.displayName}
                    </h4>
                    {server.isBuiltIn && (
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1 py-0 h-3.5 border-zinc-700 text-zinc-500"
                      >
                        Built-in
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">
                    {server.description}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className={`text-[9px] px-1.5 py-0 h-4 border ${
                        CATEGORY_COLORS[server.category] || ''
                      }`}
                    >
                      {CATEGORY_LABELS[server.category] || server.category}
                    </Badge>
                    <span className="text-[10px] text-zinc-600">
                      {server.tools.length} tools
                    </span>
                    {server.npmPackage && (
                      <span className="text-[10px] text-zinc-600 font-mono truncate">
                        {server.npmPackage}
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0">
                  {isEnabled ? (
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                      <Check className="size-2.5" />
                      Added
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-zinc-700 hover:bg-zinc-800"
                      onClick={() => onAddServer(server.name)}
                    >
                      <Plus className="size-3" />
                      Add
                    </Button>
                  )}
                </div>
              </div>

              {/* Tags */}
              {server.tags.length > 0 && (
                <div className="flex items-center gap-1 mt-2 flex-wrap">
                  {server.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="text-[9px] text-zinc-600 bg-zinc-800/50 rounded px-1.5 py-0.5"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {filteredServers.length === 0 && (
        <div className="text-center py-12 text-zinc-500 text-sm">
          {searchQuery
            ? `No servers matching "${searchQuery}"`
            : 'No servers in this category'}
        </div>
      )}

      {/* Add Custom Server Dialog */}
      <Dialog open={customDialogOpen} onOpenChange={setCustomDialogOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-700">
          <DialogHeader>
            <DialogTitle>Add Custom MCP Server</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">
                Server Name
              </label>
              <Input
                value={customServer.name}
                onChange={(e) =>
                  setCustomServer((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="my-mcp-server"
                className="bg-zinc-950 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">
                Command
              </label>
              <Input
                value={customServer.command}
                onChange={(e) =>
                  setCustomServer((p) => ({ ...p, command: e.target.value }))
                }
                placeholder="npx"
                className="bg-zinc-950 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">
                Arguments (space-separated)
              </label>
              <Input
                value={customServer.args}
                onChange={(e) =>
                  setCustomServer((p) => ({ ...p, args: e.target.value }))
                }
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
                      setCustomServer((p) => ({
                        ...p,
                        command: parsed.command,
                        args: Array.isArray(parsed.args)
                          ? parsed.args.join(' ')
                          : '',
                      }))
                    }
                  } catch {
                    // Not valid JSON yet
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCustomDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddCustom}
              disabled={
                !customServer.name.trim() || !customServer.command.trim()
              }
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="size-3.5" />
              Add Server
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import from npm Dialog */}
      <Dialog open={npmDialogOpen} onOpenChange={setNpmDialogOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-700">
          <DialogHeader>
            <DialogTitle>Import from npm</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">
                npm Package Name
              </label>
              <Input
                value={npmPackage}
                onChange={(e) => setNpmPackage(e.target.value)}
                placeholder="@anthropic-ai/mcp-fetch or mcp-some-server"
                className="bg-zinc-950 border-zinc-700 font-mono text-sm"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Enter the npm package name of an MCP server. It will be auto-configured with npx.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNpmDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleImportNpm}
              disabled={!npmPackage.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Package className="size-3.5" />
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

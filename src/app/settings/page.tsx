'use client'

import { useState, useEffect, useCallback } from 'react'
import { Settings, Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ConnectionStatus } from '@/components/settings/connection-status'
import { RemoteServerForm } from '@/components/settings/remote-server-form'
import { GitAccounts } from '@/components/settings/git-accounts'
import { useTheme } from '@/hooks/use-theme'

interface RemoteServer {
  id: string
  name: string
  host: string
  port: number
  username: string
  sshKey: string
  agents: { id: string; name: string; state: string }[]
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme()
  const [defaultMode, setDefaultMode] = useState('CONTAINER')
  const [defaultImage, setDefaultImage] = useState('pe-v2-agent:latest')
  const [servers, setServers] = useState<RemoteServer[]>([])
  const [loadingServers, setLoadingServers] = useState(true)
  const [serverFormOpen, setServerFormOpen] = useState(false)
  const [editingServer, setEditingServer] = useState<RemoteServer | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchServers = useCallback(async () => {
    try {
      const res = await fetch('/api/remote-servers')
      if (res.ok) {
        setServers(await res.json())
      }
    } catch (err) {
      console.error('Failed to fetch servers:', err)
    } finally {
      setLoadingServers(false)
    }
  }, [])

  useEffect(() => {
    fetchServers()
  }, [fetchServers])

  async function handleDeleteServer(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/remote-servers/${id}`, { method: 'DELETE' })
      if (res.ok) {
        await fetchServers()
      } else {
        const body = await res.json().catch(() => ({ error: 'Delete failed' }))
        alert(body.error || 'Delete failed')
      }
    } catch (err) {
      console.error('Failed to delete server:', err)
    } finally {
      setDeletingId(null)
    }
  }

  function handleEditServer(server: RemoteServer) {
    setEditingServer(server)
    setServerFormOpen(true)
  }

  function handleAddServer() {
    setEditingServer(null)
    setServerFormOpen(true)
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Settings className="size-6 text-zinc-400" />
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">Settings</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Configure application preferences and connections
          </p>
        </div>
      </div>

      {/* General */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">General</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-200">Default Agent Mode</p>
              <p className="text-xs text-zinc-500">Mode used when creating new agents</p>
            </div>
            <Select value={defaultMode} onValueChange={setDefaultMode}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CONTAINER">Container (Docker)</SelectItem>
                <SelectItem value="SSH">SSH (Remote)</SelectItem>
                <SelectItem value="LOCAL">Local Process</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-200">Default Docker Image</p>
              <p className="text-xs text-zinc-500">Image used for container-mode agents</p>
            </div>
            <Input
              className="w-[260px]"
              value={defaultImage}
              onChange={(e) => setDefaultImage(e.target.value)}
            />
          </div>
        </div>
      </section>

      <Separator className="bg-zinc-800" />

      {/* Connections */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">Connections</h2>
        <ConnectionStatus />
      </section>

      <Separator className="bg-zinc-800" />

      {/* Git Accounts */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">Git Accounts</h2>
        <p className="text-sm text-zinc-400">
          Connect GitHub accounts to clone private repos and manage code access per workspace.
        </p>
        <GitAccounts />
      </section>

      <Separator className="bg-zinc-800" />

      {/* Remote Servers */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-100">Remote Servers</h2>
          <Button variant="outline" size="sm" onClick={handleAddServer}>
            <Plus className="size-3.5" />
            Add Server
          </Button>
        </div>

        {loadingServers ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-6 animate-spin text-zinc-500" />
          </div>
        ) : servers.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <p>No remote servers configured</p>
            <p className="text-xs mt-1">Add SSH servers to run agents remotely</p>
          </div>
        ) : (
          <div className="space-y-2">
            {servers.map((server) => (
              <div
                key={server.id}
                className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">{server.name}</p>
                  <p className="text-xs text-zinc-500">
                    {server.username}@{server.host}:{server.port}
                    {server.agents.length > 0 &&
                      ` - ${server.agents.length} agent${server.agents.length !== 1 ? 's' : ''}`}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleEditServer(server)}
                  >
                    <Pencil className="size-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-red-400 hover:text-red-300"
                    onClick={() => handleDeleteServer(server.id)}
                    disabled={deletingId === server.id || server.agents.length > 0}
                    title={
                      server.agents.length > 0
                        ? 'Remove agents first'
                        : 'Delete server'
                    }
                  >
                    {deletingId === server.id ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <Trash2 className="size-3" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <RemoteServerForm
          open={serverFormOpen}
          onOpenChange={setServerFormOpen}
          server={editingServer}
          onSaved={fetchServers}
        />
      </section>

      <Separator className="bg-zinc-800" />

      {/* Theme */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">Theme</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-zinc-200">Dark Mode</p>
            <p className="text-xs text-zinc-500">Toggle between dark and light theme</p>
          </div>
          <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
        </div>
      </section>

      <Separator className="bg-zinc-800" />

      {/* About */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-100">About</h2>
        <div className="space-y-2 text-sm text-zinc-400">
          <p>
            <span className="text-zinc-300 font-medium">PersistentEngineerV2</span>{' '}
            - Agent Mission Control
          </p>
          <p>Version: 0.1.0</p>
          <p>
            Manage and orchestrate persistent Claude Code agents across Docker
            containers and remote SSH servers.
          </p>
        </div>
      </section>
    </div>
  )
}

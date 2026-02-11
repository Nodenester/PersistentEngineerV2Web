'use client'

import { useState } from 'react'
import { Loader2, Wifi } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface RemoteServer {
  id?: string
  name: string
  host: string
  port: number
  username: string
  sshKey: string
}

interface RemoteServerFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  server?: RemoteServer | null
  onSaved?: () => void
}

export function RemoteServerForm({ open, onOpenChange, server, onSaved }: RemoteServerFormProps) {
  const isEditing = !!server?.id
  const [form, setForm] = useState<RemoteServer>({
    name: server?.name || '',
    host: server?.host || '',
    port: server?.port || 22,
    username: server?.username || '',
    sshKey: server?.sshKey || '',
  })
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)
  const [error, setError] = useState<string | null>(null)

  function updateField<K extends keyof RemoteServer>(key: K, value: RemoteServer[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setError(null)
  }

  async function handleSave() {
    if (!form.name || !form.host || !form.username || !form.sshKey) {
      setError('All fields are required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const url = isEditing ? `/api/remote-servers/${server!.id}` : '/api/remote-servers'
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Save failed' }))
        throw new Error(body.error || 'Save failed')
      }

      onSaved?.()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleTestConnection() {
    setTesting(true)
    setTestResult(null)

    try {
      const res = await fetch('/api/remote-servers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: form.host,
          port: form.port,
          username: form.username,
          sshKey: form.sshKey,
        }),
      })

      setTestResult(res.ok ? 'success' : 'error')
    } catch {
      setTestResult('error')
    } finally {
      setTesting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit' : 'Add'} Remote Server</DialogTitle>
          <DialogDescription>
            Configure an SSH server for running remote agents.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-sm text-zinc-400">Name</label>
            <Input
              placeholder="production-server"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-sm text-zinc-400">Host</label>
              <Input
                placeholder="192.168.1.100"
                value={form.host}
                onChange={(e) => updateField('host', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-zinc-400">Port</label>
              <Input
                type="number"
                value={form.port}
                onChange={(e) => updateField('port', parseInt(e.target.value) || 22)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm text-zinc-400">Username</label>
            <Input
              placeholder="root"
              value={form.username}
              onChange={(e) => updateField('username', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm text-zinc-400">SSH Private Key</label>
            <Textarea
              className="font-mono text-xs min-h-[120px]"
              placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;..."
              value={form.sshKey}
              onChange={(e) => updateField('sshKey', e.target.value)}
            />
          </div>

          {/* Test connection */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestConnection}
              disabled={testing || !form.host || !form.username || !form.sshKey}
            >
              {testing ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Wifi className="size-3.5" />
              )}
              Test Connection
            </Button>
            {testResult === 'success' && (
              <span className="text-xs text-emerald-400">Connection successful</span>
            )}
            {testResult === 'error' && (
              <span className="text-xs text-red-400">Connection failed</span>
            )}
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            {isEditing ? 'Update' : 'Add'} Server
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

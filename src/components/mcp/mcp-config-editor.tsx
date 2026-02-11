'use client'

import { useState } from 'react'
import { Save, RotateCcw, Undo2, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface McpConfigEditorProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  serverName: string
  agentId: string
  currentConfig: Record<string, unknown>
  defaultConfig: Record<string, unknown>
  enabled: boolean
  onSaved?: () => void
}

export function McpConfigEditor({
  open,
  onOpenChange,
  serverName,
  agentId,
  currentConfig,
  defaultConfig,
  enabled,
  onSaved,
}: McpConfigEditorProps) {
  const [configText, setConfigText] = useState(() =>
    JSON.stringify(currentConfig, null, 2)
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reloading, setReloading] = useState(false)

  function validateJson(text: string): Record<string, unknown> | null {
    try {
      const parsed = JSON.parse(text)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setError('Config must be a JSON object')
        return null
      }
      setError(null)
      return parsed
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON')
      return null
    }
  }

  async function handleSave() {
    const parsed = validateJson(configText)
    if (!parsed) return

    setSaving(true)
    try {
      const res = await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { serverName, configJson: parsed, enabled },
        ]),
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

  async function handleApplyAndReload() {
    const parsed = validateJson(configText)
    if (!parsed) return

    setSaving(true)
    setReloading(true)
    try {
      // Save first
      const saveRes = await fetch(`/api/agents/${agentId}/mcp`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { serverName, configJson: parsed, enabled },
        ]),
      })

      if (!saveRes.ok) {
        const body = await saveRes.json().catch(() => ({ error: 'Save failed' }))
        throw new Error(body.error || 'Save failed')
      }

      // Then reload
      const reloadRes = await fetch(`/api/agents/${agentId}/mcp/reload`, {
        method: 'POST',
      })

      if (!reloadRes.ok) {
        const body = await reloadRes.json().catch(() => ({ error: 'Reload failed' }))
        throw new Error(body.error || 'Reload failed')
      }

      onSaved?.()
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operation failed')
    } finally {
      setSaving(false)
      setReloading(false)
    }
  }

  function handleReset() {
    setConfigText(JSON.stringify(defaultConfig, null, 2))
    setError(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure: {serverName}</DialogTitle>
          <DialogDescription>
            Edit the JSON configuration for this MCP server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Textarea
            className="font-mono text-xs min-h-[200px]"
            value={configText}
            onChange={(e) => {
              setConfigText(e.target.value)
              setError(null)
            }}
            disabled={saving}
          />
          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={saving}
            className="mr-auto"
          >
            <Undo2 className="size-3.5" />
            Reset to Defaults
          </Button>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving && !reloading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Save
          </Button>
          <Button size="sm" onClick={handleApplyAndReload} disabled={saving}>
            {reloading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RotateCcw className="size-3.5" />
            )}
            Apply & Reload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

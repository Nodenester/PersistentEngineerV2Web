'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Send,
  Square,
  RotateCcw,
  Trash2,
  XCircle,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { BatchTaskDialog } from './batch-task-dialog'

interface AgentInfo {
  id: string
  name: string
}

interface MultiSelectToolbarProps {
  selectedAgents: AgentInfo[]
  onDeselectAll: () => void
  onSelectionAction?: () => void
}

export function MultiSelectToolbar({
  selectedAgents,
  onDeselectAll,
  onSelectionAction,
}: MultiSelectToolbarProps) {
  const [batchTaskOpen, setBatchTaskOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [actionInProgress, setActionInProgress] = useState<string | null>(null)

  // Close with Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedAgents.length > 0) {
        onDeselectAll()
      }
    },
    [selectedAgents.length, onDeselectAll]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  if (selectedAgents.length === 0) return null

  async function sendBatchCommand(type: string) {
    setActionInProgress(type)
    try {
      await Promise.all(
        selectedAgents.map((agent) =>
          fetch(`/api/agents/${agent.id}/command`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type }),
          })
        )
      )
      onSelectionAction?.()
    } catch (err) {
      console.error(`Batch ${type} failed:`, err)
    } finally {
      setActionInProgress(null)
    }
  }

  async function handleDeleteAll() {
    setActionInProgress('delete')
    try {
      await Promise.all(
        selectedAgents.map((agent) =>
          fetch(`/api/agents/${agent.id}`, { method: 'DELETE' })
        )
      )
      onDeselectAll()
      onSelectionAction?.()
    } catch (err) {
      console.error('Batch delete failed:', err)
    } finally {
      setActionInProgress(null)
      setConfirmDelete(false)
    }
  }

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-200">
        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 shadow-2xl shadow-black/50">
          <span className="text-sm font-medium text-zinc-200 mr-2">
            {selectedAgents.length} agent{selectedAgents.length !== 1 ? 's' : ''} selected
          </span>

          <div className="w-px h-5 bg-zinc-700" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setBatchTaskOpen(true)}
            disabled={actionInProgress !== null}
          >
            <Send className="size-3.5" />
            Send Task
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => sendBatchCommand('stop_task')}
            disabled={actionInProgress !== null}
          >
            {actionInProgress === 'stop_task' ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Square className="size-3.5" />
            )}
            Stop All
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => sendBatchCommand('restart')}
            disabled={actionInProgress !== null}
          >
            {actionInProgress === 'restart' ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RotateCcw className="size-3.5" />
            )}
            Restart All
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="text-red-400 hover:text-red-300"
            onClick={() => setConfirmDelete(true)}
            disabled={actionInProgress !== null}
          >
            {actionInProgress === 'delete' ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Delete All
          </Button>

          <div className="w-px h-5 bg-zinc-700" />

          <Button variant="ghost" size="sm" onClick={onDeselectAll}>
            <XCircle className="size-3.5" />
            Deselect
          </Button>
        </div>
      </div>

      {/* Batch task dialog */}
      <BatchTaskDialog
        open={batchTaskOpen}
        onOpenChange={setBatchTaskOpen}
        agents={selectedAgents}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selectedAgents.length} Agent{selectedAgents.length !== 1 ? 's' : ''}?</DialogTitle>
            <DialogDescription>
              This will permanently delete the selected agents and their containers. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-1.5 py-2">
            {selectedAgents.map((a) => (
              <span
                key={a.id}
                className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 rounded px-2 py-0.5"
              >
                {a.name}
              </span>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDelete(false)}
              disabled={actionInProgress === 'delete'}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAll}
              disabled={actionInProgress === 'delete'}
            >
              {actionInProgress === 'delete' ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete All'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

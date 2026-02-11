'use client'

import { useState } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { Loader2, Send, CheckCircle2, XCircle } from 'lucide-react'

interface AgentInfo {
  id: string
  name: string
}

interface BatchTaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  agents: AgentInfo[]
}

interface SendResult {
  agentId: string
  agentName: string
  status: 'pending' | 'sending' | 'success' | 'error'
  error?: string
}

export function BatchTaskDialog({ open, onOpenChange, agents }: BatchTaskDialogProps) {
  const [task, setTask] = useState('')
  const [sending, setSending] = useState(false)
  const [results, setResults] = useState<SendResult[]>([])

  async function handleSend() {
    if (!task.trim() || agents.length === 0) return

    setSending(true)
    const initialResults: SendResult[] = agents.map((a) => ({
      agentId: a.id,
      agentName: a.name,
      status: 'pending',
    }))
    setResults(initialResults)

    for (let i = 0; i < agents.length; i++) {
      const agent = agents[i]
      setResults((prev) =>
        prev.map((r) =>
          r.agentId === agent.id ? { ...r, status: 'sending' } : r
        )
      )

      try {
        const res = await fetch(`/api/agents/${agent.id}/command`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'send_task', parameters: { task: task.trim() } }),
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: 'Request failed' }))
          throw new Error(body.error || 'Request failed')
        }

        setResults((prev) =>
          prev.map((r) =>
            r.agentId === agent.id ? { ...r, status: 'success' } : r
          )
        )
      } catch (err) {
        setResults((prev) =>
          prev.map((r) =>
            r.agentId === agent.id
              ? { ...r, status: 'error', error: err instanceof Error ? err.message : 'Unknown error' }
              : r
          )
        )
      }
    }

    setSending(false)
  }

  function handleClose() {
    if (!sending) {
      setTask('')
      setResults([])
      onOpenChange(false)
    }
  }

  const allDone = results.length > 0 && results.every((r) => r.status === 'success' || r.status === 'error')
  const successCount = results.filter((r) => r.status === 'success').length
  const errorCount = results.filter((r) => r.status === 'error').length

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Send Task to {agents.length} Agent{agents.length !== 1 ? 's' : ''}</DialogTitle>
          <DialogDescription>
            This task will be sent to all selected agents simultaneously.
          </DialogDescription>
        </DialogHeader>

        {/* Agent list */}
        <div className="flex flex-wrap gap-1.5">
          {agents.map((a) => {
            const result = results.find((r) => r.agentId === a.id)
            return (
              <Badge
                key={a.id}
                variant="outline"
                className={
                  result?.status === 'success'
                    ? 'border-emerald-500/50 text-emerald-400'
                    : result?.status === 'error'
                    ? 'border-red-500/50 text-red-400'
                    : result?.status === 'sending'
                    ? 'border-blue-500/50 text-blue-400'
                    : ''
                }
              >
                {result?.status === 'sending' && <Loader2 className="size-3 animate-spin" />}
                {result?.status === 'success' && <CheckCircle2 className="size-3" />}
                {result?.status === 'error' && <XCircle className="size-3" />}
                {a.name}
              </Badge>
            )
          })}
        </div>

        {/* Task input */}
        {!allDone && (
          <Textarea
            placeholder="Describe the task to send to all selected agents..."
            value={task}
            onChange={(e) => setTask(e.target.value)}
            disabled={sending}
            className="min-h-[100px]"
          />
        )}

        {/* Progress summary */}
        {allDone && (
          <div className="text-sm text-zinc-400 py-2">
            Completed: {successCount} succeeded, {errorCount} failed
          </div>
        )}

        <DialogFooter>
          {allDone ? (
            <Button onClick={handleClose}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={handleClose} disabled={sending}>
                Cancel
              </Button>
              <Button onClick={handleSend} disabled={sending || !task.trim()}>
                {sending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Sending ({results.filter((r) => r.status === 'success' || r.status === 'error').length}/{agents.length})
                  </>
                ) : (
                  <>
                    <Send className="size-4" />
                    Send Task
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

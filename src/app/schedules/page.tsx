'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Clock, Plus, Play, Pause, RotateCcw, Trash2, Zap,
  Loader2, ChevronDown, AlertCircle, CheckCircle2, XCircle, Timer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from '@/components/ui/dialog'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface AgentSummary {
  id: string
  name: string
  state: string
}

interface CronJob {
  id: string
  name: string
  description: string | null
  agentId: string
  enabled: boolean
  scheduleType: string
  cronExpression: string | null
  intervalMinutes: number | null
  timezone: string
  actionType: string
  actionPayload: Record<string, string>
  retryOnFailure: boolean
  maxRetries: number
  cooldownMinutes: number
  lastRunAt: string | null
  nextRunAt: string | null
  runCount: number
  createdAt: string
  agent: { id: string; name: string; state: string }
}

interface EventTrigger {
  id: string
  name: string
  description: string | null
  enabled: boolean
  eventType: string
  sourceAgentId: string | null
  condition: Record<string, string> | null
  targetAgentId: string
  actionType: string
  actionPayload: Record<string, string>
  cooldownSeconds: number
  delaySeconds: number
  triggerCount: number
  lastTriggeredAt: string | null
  createdAt: string
}

interface LogEntry {
  id: string
  type: 'cron' | 'trigger'
  name: string
  status: string
  timestamp: string
  duration?: number | null
  output?: string | null
  error?: string | null
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const SCHEDULE_TYPES = [
  { value: 'INTERVAL', label: 'Interval' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'CRON', label: 'Cron Expression' },
  { value: 'ONE_TIME', label: 'One-time' },
]

const ACTION_TYPES = [
  { value: 'PROMPT_AGENT', label: 'Prompt Agent' },
  { value: 'SEND_MESSAGE', label: 'Send Message' },
  { value: 'START_AGENT', label: 'Start Agent' },
  { value: 'STOP_AGENT', label: 'Stop Agent' },
  { value: 'RESTART_AGENT', label: 'Restart Agent' },
]

const TRIGGER_ACTION_TYPES = [
  ...ACTION_TYPES,
  { value: 'RUN_CRON_JOB', label: 'Run Cron Job' },
]

const TRIGGER_EVENT_TYPES = [
  { value: 'AGENT_ONLINE', label: 'Agent Online' },
  { value: 'AGENT_OFFLINE', label: 'Agent Offline' },
  { value: 'AGENT_STARTED_WORKING', label: 'Agent Started Working' },
  { value: 'AGENT_FINISHED_WORKING', label: 'Agent Finished Working' },
  { value: 'AGENT_ERROR', label: 'Agent Error' },
  { value: 'AGENT_STATE_CHANGED', label: 'Agent State Changed' },
  { value: 'TASK_COMPLETED', label: 'Task Completed' },
  { value: 'TASK_FAILED', label: 'Task Failed' },
  { value: 'MESSAGE_RECEIVED', label: 'Message Received' },
  { value: 'SESSION_STARTED', label: 'Session Started' },
  { value: 'SESSION_ENDED', label: 'Session Ended' },
  { value: 'CRON_JOB_COMPLETED', label: 'Cron Job Completed' },
  { value: 'CRON_JOB_FAILED', label: 'Cron Job Failed' },
  { value: 'WEBHOOK_RECEIVED', label: 'Webhook Received' },
  { value: 'CREDENTIAL_EXPIRED', label: 'Credential Expired' },
  { value: 'CONTAINER_HEALTH_FAILED', label: 'Container Health Failed' },
]

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function SchedulesPage() {
  const [agents, setAgents] = useState<AgentSummary[]>([])
  const [cronJobs, setCronJobs] = useState<CronJob[]>([])
  const [triggers, setTriggers] = useState<EventTrigger[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [showCronDialog, setShowCronDialog] = useState(false)
  const [showTriggerDialog, setShowTriggerDialog] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      const [agentsRes, cronRes, triggersRes] = await Promise.all([
        fetch('/api/agents'),
        fetch('/api/cron-jobs'),
        fetch('/api/triggers'),
      ])

      if (agentsRes.ok) setAgents(await agentsRes.json())
      if (cronRes.ok) setCronJobs(await cronRes.json())
      if (triggersRes.ok) setTriggers(await triggersRes.json())
    } catch (err) {
      console.error('Failed to load schedules data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Build combined logs from cron jobs (fetch top logs per job)
  useEffect(() => {
    async function fetchLogs() {
      const entries: LogEntry[] = []

      for (const job of cronJobs.slice(0, 10)) {
        try {
          const res = await fetch(`/api/cron-jobs/${job.id}/logs?limit=5`)
          if (res.ok) {
            const data = await res.json()
            for (const log of data.logs) {
              entries.push({
                id: log.id,
                type: 'cron',
                name: job.name,
                status: log.status,
                timestamp: log.startedAt,
                duration: log.duration,
                output: log.output,
                error: log.error,
              })
            }
          }
        } catch { /* ignore */ }
      }

      for (const trigger of triggers.slice(0, 10)) {
        try {
          const res = await fetch(`/api/triggers/${trigger.id}/logs?limit=5`)
          if (res.ok) {
            const data = await res.json()
            for (const log of data.logs) {
              entries.push({
                id: log.id,
                type: 'trigger',
                name: trigger.name,
                status: log.status,
                timestamp: log.createdAt,
              })
            }
          }
        } catch { /* ignore */ }
      }

      entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setLogs(entries.slice(0, 50))
    }

    if (cronJobs.length > 0 || triggers.length > 0) {
      fetchLogs()
    }
  }, [cronJobs, triggers])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="size-8 animate-spin text-zinc-500" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Clock className="size-6 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-zinc-50">Schedules</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Cron jobs, event triggers, and execution logs
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="cron-jobs">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="cron-jobs">Cron Jobs</TabsTrigger>
          <TabsTrigger value="event-triggers">Event Triggers</TabsTrigger>
          <TabsTrigger value="execution-logs">Execution Logs</TabsTrigger>
        </TabsList>

        {/* ------ Cron Jobs Tab ------ */}
        <TabsContent value="cron-jobs" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              {cronJobs.length} job{cronJobs.length !== 1 ? 's' : ''} configured
            </p>
            <Button size="sm" onClick={() => setShowCronDialog(true)}>
              <Plus className="size-4 mr-1" /> New Cron Job
            </Button>
          </div>

          {cronJobs.length === 0 && (
            <div className="text-center py-12 text-zinc-500">
              <Clock className="size-10 mx-auto mb-3 opacity-30" />
              <p>No cron jobs yet</p>
              <p className="text-sm mt-1">Create one to automate agent tasks on a schedule</p>
            </div>
          )}

          {cronJobs.map((job) => (
            <CronJobCard
              key={job.id}
              job={job}
              onRefresh={fetchData}
            />
          ))}
        </TabsContent>

        {/* ------ Event Triggers Tab ------ */}
        <TabsContent value="event-triggers" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              {triggers.length} trigger{triggers.length !== 1 ? 's' : ''} configured
            </p>
            <Button size="sm" onClick={() => setShowTriggerDialog(true)}>
              <Plus className="size-4 mr-1" /> New Trigger
            </Button>
          </div>

          {triggers.length === 0 && (
            <div className="text-center py-12 text-zinc-500">
              <Zap className="size-10 mx-auto mb-3 opacity-30" />
              <p>No event triggers yet</p>
              <p className="text-sm mt-1">Create triggers to react to agent events automatically</p>
            </div>
          )}

          {triggers.map((trigger) => (
            <TriggerCard
              key={trigger.id}
              trigger={trigger}
              agents={agents}
              onRefresh={fetchData}
            />
          ))}
        </TabsContent>

        {/* ------ Execution Logs Tab ------ */}
        <TabsContent value="execution-logs" className="space-y-2 mt-4">
          {logs.length === 0 && (
            <div className="text-center py-12 text-zinc-500">
              <Timer className="size-10 mx-auto mb-3 opacity-30" />
              <p>No execution logs yet</p>
            </div>
          )}

          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-zinc-900/50 border border-zinc-800"
            >
              <StatusIcon status={log.status} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-200 truncate">
                    {log.name}
                  </span>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {log.type}
                  </Badge>
                </div>
                {(log.output || log.error) && (
                  <p className="text-xs text-zinc-500 truncate mt-0.5">
                    {log.error || log.output}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-zinc-400">
                  {formatRelative(log.timestamp)}
                </div>
                {log.duration != null && (
                  <div className="text-[10px] text-zinc-600">{log.duration}ms</div>
                )}
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CreateCronDialog
        open={showCronDialog}
        onClose={() => setShowCronDialog(false)}
        agents={agents}
        onCreated={fetchData}
      />
      <CreateTriggerDialog
        open={showTriggerDialog}
        onClose={() => setShowTriggerDialog(false)}
        agents={agents}
        onCreated={fetchData}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Cron Job Card
// ---------------------------------------------------------------------------
function CronJobCard({ job, onRefresh }: { job: CronJob; onRefresh: () => void }) {
  const [busy, setBusy] = useState(false)

  async function toggle() {
    setBusy(true)
    await fetch(`/api/cron-jobs/${job.id}/toggle`, { method: 'POST' })
    onRefresh()
    setBusy(false)
  }

  async function runNow() {
    setBusy(true)
    await fetch(`/api/cron-jobs/${job.id}/run`, { method: 'POST' })
    onRefresh()
    setBusy(false)
  }

  async function remove() {
    if (!confirm(`Delete cron job "${job.name}"?`)) return
    await fetch(`/api/cron-jobs/${job.id}`, { method: 'DELETE' })
    onRefresh()
  }

  return (
    <Card className="bg-zinc-900/50 border-zinc-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <CardTitle className="text-base text-zinc-100 truncate">
              {job.name}
            </CardTitle>
            <Badge
              variant={job.enabled ? 'default' : 'secondary'}
              className={job.enabled ? 'bg-emerald-600/20 text-emerald-400 border-emerald-600/30' : ''}
            >
              {job.enabled ? 'Active' : 'Paused'}
            </Badge>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon-sm" onClick={runNow} disabled={busy} title="Run Now">
              <Play className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={toggle} disabled={busy} title={job.enabled ? 'Pause' : 'Resume'}>
              {job.enabled ? <Pause className="size-3.5" /> : <RotateCcw className="size-3.5" />}
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={remove} className="text-red-400 hover:text-red-300" title="Delete">
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div>
            <span className="text-zinc-500 text-xs">Agent</span>
            <p className="text-zinc-300">{job.agent.name}</p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Schedule</span>
            <p className="text-zinc-300">{formatSchedule(job)}</p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Next Run</span>
            <p className="text-zinc-300">
              {job.nextRunAt ? formatRelative(job.nextRunAt) : '-'}
            </p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Runs</span>
            <p className="text-zinc-300">{job.runCount}</p>
          </div>
        </div>
        {job.description && (
          <p className="text-xs text-zinc-500 mt-2">{job.description}</p>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Trigger Card
// ---------------------------------------------------------------------------
function TriggerCard({
  trigger,
  agents,
  onRefresh,
}: {
  trigger: EventTrigger
  agents: AgentSummary[]
  onRefresh: () => void
}) {
  async function toggleEnabled() {
    await fetch(`/api/triggers/${trigger.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !trigger.enabled }),
    })
    onRefresh()
  }

  async function remove() {
    if (!confirm(`Delete trigger "${trigger.name}"?`)) return
    await fetch(`/api/triggers/${trigger.id}`, { method: 'DELETE' })
    onRefresh()
  }

  const sourceAgent = agents.find((a) => a.id === trigger.sourceAgentId)
  const targetAgent = agents.find((a) => a.id === trigger.targetAgentId)
  const eventLabel = TRIGGER_EVENT_TYPES.find((e) => e.value === trigger.eventType)?.label || trigger.eventType

  return (
    <Card className="bg-zinc-900/50 border-zinc-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Zap className="size-4 text-amber-400 shrink-0" />
            <CardTitle className="text-base text-zinc-100 truncate">
              {trigger.name}
            </CardTitle>
            <Badge
              variant={trigger.enabled ? 'default' : 'secondary'}
              className={trigger.enabled ? 'bg-emerald-600/20 text-emerald-400 border-emerald-600/30' : ''}
            >
              {trigger.enabled ? 'Active' : 'Disabled'}
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Switch checked={trigger.enabled} onCheckedChange={toggleEnabled} />
            <Button variant="ghost" size="icon-sm" onClick={remove} className="text-red-400 hover:text-red-300" title="Delete">
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div>
            <span className="text-zinc-500 text-xs">Event</span>
            <p className="text-zinc-300">{eventLabel}</p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Source</span>
            <p className="text-zinc-300">{sourceAgent?.name || 'Any Agent'}</p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Target</span>
            <p className="text-zinc-300">{targetAgent?.name || trigger.targetAgentId}</p>
          </div>
          <div>
            <span className="text-zinc-500 text-xs">Fired</span>
            <p className="text-zinc-300">{trigger.triggerCount}x</p>
          </div>
        </div>
        {trigger.description && (
          <p className="text-xs text-zinc-500 mt-2">{trigger.description}</p>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Create Cron Job Dialog
// ---------------------------------------------------------------------------
function CreateCronDialog({
  open, onClose, agents, onCreated,
}: {
  open: boolean
  onClose: () => void
  agents: AgentSummary[]
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [agentId, setAgentId] = useState('')
  const [scheduleType, setScheduleType] = useState('INTERVAL')
  const [cronExpression, setCronExpression] = useState('')
  const [intervalMinutes, setIntervalMinutes] = useState('30')
  const [actionType, setActionType] = useState('PROMPT_AGENT')
  const [actionContent, setActionContent] = useState('')
  const [retryOnFailure, setRetryOnFailure] = useState(false)
  const [maxRetries, setMaxRetries] = useState('3')
  const [cooldownMinutes, setCooldownMinutes] = useState('0')
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setAgentId('')
    setScheduleType('INTERVAL')
    setCronExpression('')
    setIntervalMinutes('30')
    setActionType('PROMPT_AGENT')
    setActionContent('')
    setRetryOnFailure(false)
    setMaxRetries('3')
    setCooldownMinutes('0')
  }

  async function handleSubmit() {
    if (!name || !agentId) return
    setSaving(true)

    await fetch('/api/cron-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: description || undefined,
        agentId,
        scheduleType,
        cronExpression: scheduleType === 'CRON' ? cronExpression : scheduleType === 'DAILY' ? `0 9 * * *` : undefined,
        intervalMinutes: scheduleType === 'INTERVAL' ? Number(intervalMinutes) : undefined,
        actionType,
        actionPayload: { content: actionContent },
        retryOnFailure,
        maxRetries: Number(maxRetries),
        cooldownMinutes: Number(cooldownMinutes),
      }),
    })

    setSaving(false)
    reset()
    onClose()
    onCreated()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="bg-zinc-950 border-zinc-800 max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">New Cron Job</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Daily test suite"
              className="bg-zinc-900 border-zinc-700"
            />
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="bg-zinc-900 border-zinc-700"
            />
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Agent</label>
            <Select value={agentId} onValueChange={setAgentId}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue placeholder="Select agent" />
              </SelectTrigger>
              <SelectContent>
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Schedule Type</label>
            <Select value={scheduleType} onValueChange={setScheduleType}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCHEDULE_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {scheduleType === 'INTERVAL' && (
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Interval (minutes)</label>
              <Input
                type="number"
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(e.target.value)}
                min={1}
                className="bg-zinc-900 border-zinc-700"
              />
            </div>
          )}

          {scheduleType === 'CRON' && (
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Cron Expression</label>
              <Input
                value={cronExpression}
                onChange={(e) => setCronExpression(e.target.value)}
                placeholder="*/5 * * * *"
                className="bg-zinc-900 border-zinc-700 font-mono"
              />
              <p className="text-[10px] text-zinc-600 mt-1">
                Format: minute hour day-of-month month day-of-week
              </p>
            </div>
          )}

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Action</label>
            <Select value={actionType} onValueChange={setActionType}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACTION_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(actionType === 'PROMPT_AGENT' || actionType === 'SEND_MESSAGE') && (
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Message / Prompt</label>
              <Textarea
                value={actionContent}
                onChange={(e) => setActionContent(e.target.value)}
                placeholder="Run the daily test suite and report results"
                rows={3}
                className="bg-zinc-900 border-zinc-700"
              />
              <p className="text-[10px] text-zinc-600 mt-1">
                Variables: {'{date}'} {'{time}'} {'{agent_name}'} {'{job_name}'} {'{run_count}'}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3">
            <Switch checked={retryOnFailure} onCheckedChange={setRetryOnFailure} />
            <label className="text-sm text-zinc-400">Retry on failure</label>
          </div>

          {retryOnFailure && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-zinc-400 mb-1 block">Max Retries</label>
                <Input
                  type="number"
                  value={maxRetries}
                  onChange={(e) => setMaxRetries(e.target.value)}
                  min={1}
                  max={10}
                  className="bg-zinc-900 border-zinc-700"
                />
              </div>
              <div>
                <label className="text-sm text-zinc-400 mb-1 block">Cooldown (min)</label>
                <Input
                  type="number"
                  value={cooldownMinutes}
                  onChange={(e) => setCooldownMinutes(e.target.value)}
                  min={0}
                  className="bg-zinc-900 border-zinc-700"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={!name || !agentId || saving}>
            {saving ? <Loader2 className="size-4 animate-spin mr-1" /> : <Plus className="size-4 mr-1" />}
            Create Job
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Create Trigger Dialog
// ---------------------------------------------------------------------------
function CreateTriggerDialog({
  open, onClose, agents, onCreated,
}: {
  open: boolean
  onClose: () => void
  agents: AgentSummary[]
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [eventType, setEventType] = useState('')
  const [sourceAgentId, setSourceAgentId] = useState('any')
  const [targetAgentId, setTargetAgentId] = useState('')
  const [actionType, setActionType] = useState('PROMPT_AGENT')
  const [actionContent, setActionContent] = useState('')
  const [conditionJson, setConditionJson] = useState('')
  const [cooldownSeconds, setCooldownSeconds] = useState('0')
  const [delaySeconds, setDelaySeconds] = useState('0')
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setEventType('')
    setSourceAgentId('any')
    setTargetAgentId('')
    setActionType('PROMPT_AGENT')
    setActionContent('')
    setConditionJson('')
    setCooldownSeconds('0')
    setDelaySeconds('0')
  }

  async function handleSubmit() {
    if (!name || !eventType || !targetAgentId) return
    setSaving(true)

    let condition: Record<string, string> | null = null
    if (conditionJson.trim()) {
      try {
        condition = JSON.parse(conditionJson)
      } catch {
        // Invalid JSON -- skip
      }
    }

    await fetch('/api/triggers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: description || undefined,
        eventType,
        sourceAgentId: sourceAgentId === 'any' ? null : sourceAgentId,
        condition,
        targetAgentId,
        actionType,
        actionPayload: { content: actionContent },
        cooldownSeconds: Number(cooldownSeconds),
        delaySeconds: Number(delaySeconds),
      }),
    })

    setSaving(false)
    reset()
    onClose()
    onCreated()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="bg-zinc-950 border-zinc-800 max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">New Event Trigger</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Agent finished - notify reviewer"
              className="bg-zinc-900 border-zinc-700"
            />
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="bg-zinc-900 border-zinc-700"
            />
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Event Type</label>
            <Select value={eventType} onValueChange={setEventType}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue placeholder="Select event" />
              </SelectTrigger>
              <SelectContent>
                {TRIGGER_EVENT_TYPES.map((e) => (
                  <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Source Agent</label>
            <Select value={sourceAgentId} onValueChange={setSourceAgentId}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any Agent</SelectItem>
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Target Agent</label>
            <Select value={targetAgentId} onValueChange={setTargetAgentId}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue placeholder="Select target agent" />
              </SelectTrigger>
              <SelectContent>
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">Action</label>
            <Select value={actionType} onValueChange={setActionType}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRIGGER_ACTION_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(actionType === 'PROMPT_AGENT' || actionType === 'SEND_MESSAGE') && (
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Message / Prompt</label>
              <Textarea
                value={actionContent}
                onChange={(e) => setActionContent(e.target.value)}
                placeholder="Agent {agent_name} has {event_type}. Please review."
                rows={3}
                className="bg-zinc-900 border-zinc-700"
              />
              <p className="text-[10px] text-zinc-600 mt-1">
                Variables: {'{agent_name}'} {'{agent_id}'} {'{event_type}'} {'{old_state}'} {'{new_state}'}
              </p>
            </div>
          )}

          <div>
            <label className="text-sm text-zinc-400 mb-1 block">
              Condition JSON <span className="text-zinc-600">(optional)</span>
            </label>
            <Textarea
              value={conditionJson}
              onChange={(e) => setConditionJson(e.target.value)}
              placeholder='{"state": "ERROR"}'
              rows={2}
              className="bg-zinc-900 border-zinc-700 font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Cooldown (sec)</label>
              <Input
                type="number"
                value={cooldownSeconds}
                onChange={(e) => setCooldownSeconds(e.target.value)}
                min={0}
                className="bg-zinc-900 border-zinc-700"
              />
            </div>
            <div>
              <label className="text-sm text-zinc-400 mb-1 block">Delay (sec)</label>
              <Input
                type="number"
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(e.target.value)}
                min={0}
                className="bg-zinc-900 border-zinc-700"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={!name || !eventType || !targetAgentId || saving}>
            {saving ? <Loader2 className="size-4 animate-spin mr-1" /> : <Zap className="size-4 mr-1" />}
            Create Trigger
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'success':
    case 'fired':
      return <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
    case 'failed':
      return <XCircle className="size-4 text-red-400 shrink-0" />
    case 'skipped':
    case 'skipped_cooldown':
    case 'skipped_condition':
      return <ChevronDown className="size-4 text-zinc-500 shrink-0" />
    default:
      return <AlertCircle className="size-4 text-amber-400 shrink-0" />
  }
}

function formatSchedule(job: CronJob): string {
  switch (job.scheduleType) {
    case 'INTERVAL':
      return `Every ${job.intervalMinutes}m`
    case 'DAILY':
      return 'Daily'
    case 'WEEKLY':
      return 'Weekly'
    case 'MONTHLY':
      return 'Monthly'
    case 'CRON':
      return job.cronExpression || 'Custom'
    case 'ONE_TIME':
      return 'One-time'
    default:
      return job.scheduleType
  }
}

function formatRelative(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  if (diff < 0) {
    const absDiff = Math.abs(diff)
    if (absDiff < 60_000) return 'in <1m'
    if (absDiff < 3_600_000) return `in ${Math.round(absDiff / 60_000)}m`
    if (absDiff < 86_400_000) return `in ${Math.round(absDiff / 3_600_000)}h`
    return `in ${Math.round(absDiff / 86_400_000)}d`
  }
  if (diff < 60_000) return '<1m ago'
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)}h ago`
  return `${Math.round(diff / 86_400_000)}d ago`
}

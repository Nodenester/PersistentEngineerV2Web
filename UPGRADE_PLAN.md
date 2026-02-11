# Persistent Engineer V2 — Comprehensive Upgrade Plan

> Generated 2026-02-11 from full analysis of PersistentEngineerV2, PersistentEngineerV2Web, PersistentEngineerV1, AgentCompanyEngineer, and AgentCompanyWeb.

---

## Table of Contents

1. [Phase 0: Claude Subscription & Credential Management](#phase-0)
2. [Phase 1: MCP Tool Library System](#phase-1)
3. [Phase 2: Multiple Sessions Per Agent](#phase-2)
4. [Phase 3: Cron Jobs & Scheduled Tasks](#phase-3)
5. [Phase 4: Git Webhooks](#phase-4)
6. [Phase 5: Event-Driven Triggers](#phase-5)
7. [Phase 6: Inter-Agent Messaging & Teams](#phase-6)
8. [Phase 7: Agent Groups & Shared Credentials](#phase-7)
9. [Phase 8: GitHub OAuth](#phase-8)
10. [Phase 9: Dashboard & Monitoring](#phase-9)
11. [Phase 10: UI Polish & Power Features](#phase-10)
12. [Phase 11: Stability & Infrastructure](#phase-11)
13. [Database Schema Changes (All Phases)](#db-schema)
14. [File Map](#file-map)

---

<a id="phase-0"></a>
## Phase 0: Claude Subscription & Credential Management

**Goal:** Agents use the host PC's Claude login (subscription) instead of API keys. Credentials auto-refresh. Claude Code auto-updates inside containers.

### 0.1 Mount Host `~/.claude` Into Containers

**File: `src/lib/docker.ts` → `createAgentContainer()`**

Currently the container only mounts the Docker socket. We need to also mount the host's `~/.claude` directory so the agent inherits the user's Claude subscription login.

```
Changes to AgentContainerConfig:
+ claudeCredentialsPath?: string  // defaults to ~/.claude on host
+ autoUpdateClaude?: boolean      // defaults to true
```

```
Changes to createAgentContainer():
HostConfig.Binds should add:
  - `${userHomeDir}/.claude:/claude-credentials:ro`

  (read-only mount — entrypoint.sh already copies from /claude-credentials to ~/.claude)
```

The entrypoint.sh in the daemon already handles this:
```bash
# daemon-entrypoint.sh already does:
# Copy credentials from mounted /claude-credentials to ~/.claude
```

**What needs to change:**
- `docker.ts:81-117` — Add `~/.claude` bind mount to `HostConfig.Binds`
- `agent-service.ts` — Pass `claudeCredentialsPath` to container config
- Detect host home dir: `process.env.USERPROFILE` (Windows) or `process.env.HOME` (Linux)
- Create agent dialog — remove the API key field when using subscription mode, add a toggle "Use host Claude subscription"

### 0.2 Auto-Refresh Credentials When Expired

**File: `daemon/daemon.py`**

The daemon needs a credential health check loop:

```python
# New method: check_credential_health()
# Runs every 60 seconds
# 1. Check if ~/.claude/credentials.json exists and is valid
# 2. If expired/missing, re-copy from /claude-credentials mount
# 3. If /claude-credentials also expired, publish "credential_expired" event
# 4. The web UI shows a banner: "Agent X needs credential refresh"
# 5. User re-authenticates on host, container picks up new creds on next check
```

**Files to modify:**
- `daemon/daemon.py` — Add `credential_health_check()` method, call from main loop
- `daemon-entrypoint.sh` — Add a cron/watcher that re-copies credentials periodically
- `src/hooks/use-agent-events.ts` — Handle `credential_expired` event type
- `src/components/agents/agent-card.tsx` — Show warning badge when creds expired

### 0.3 Claude Code Auto-Update

**File: `daemon-entrypoint.sh`**

Add to the entrypoint before starting the daemon:

```bash
# Auto-update Claude Code on container start
npm update -g @anthropic-ai/claude-code 2>&1 | head -5
```

**File: `daemon/daemon.py`**

Add a periodic update check (daily):

```python
# New method: check_claude_update()
# Runs once per day (track last check in state file)
# 1. Run: npm outdated -g @anthropic-ai/claude-code
# 2. If update available, run: npm update -g @anthropic-ai/claude-code
# 3. Publish "claude_updated" event with version info
```

**Web UI additions:**
- `src/app/api/agents/[id]/update-claude/route.ts` — Already exists! Just needs to trigger the update command via Redis
- Agent settings panel — Show current Claude Code version, "Update" button

### 0.4 Remove API Key Requirement

**File: `src/components/agents/create-agent-dialog.tsx`**

Add auth mode selector:
```
○ Use host Claude subscription (Recommended)
○ Use API key (manual)
```

When "subscription" is selected:
- Hide API key field
- Container gets `~/.claude` mount instead
- No API_KEY env var passed

**File: `src/lib/agents/agent-service.ts`**
- Skip API key validation when using subscription mode
- Add `authMode: 'subscription' | 'apikey'` to Agent config JSON

---

<a id="phase-1"></a>
## Phase 1: MCP Tool Library System

**Goal:** A browsable library of MCP tools. Per-tool enable/disable within servers. Default tool sets. Easy to add custom tools. Claude-memory and recurrent-lm as built-in options.

### 1.1 Expand MCP Registry to a Full Library

**File: `src/lib/mcp-registry.ts`**

Transform from hardcoded 8-server array to a categorized library with tool-level granularity:

```typescript
export interface McpTool {
  name: string
  description: string
  dangerous?: boolean    // e.g. mouse_click, rm
  defaultEnabled: boolean
}

export interface McpServerEntry {
  name: string
  displayName: string
  description: string
  category: 'filesystem' | 'development' | 'automation' | 'ai' | 'networking' | 'database' | 'cloud' | 'custom'
  icon?: string            // lucide icon name
  defaultConfig: Record<string, unknown>
  configSchema: Record<string, unknown>
  tools: McpTool[]         // individual tools this server provides
  isDefault: boolean       // included in new agents by default
  isBuiltIn: boolean       // ships with the container image
  npmPackage?: string      // for install/update
  version?: string
  tags: string[]           // for search: ["git", "version-control", "github"]
}
```

**New servers to add to the library:**

| Name | Package | Category | Default? |
|------|---------|----------|----------|
| claude-memory | `@anthropic-ai/claude-memory` | ai | Yes |
| recurrent-lm | `recurrent-lm-mcp` | ai | Yes |
| docker | `mcp-docker` | development | No |
| postgres | `@anthropic-ai/mcp-postgres` | database | No |
| redis | `mcp-redis` | database | No |
| github | `@anthropic-ai/mcp-github` | development | No |
| slack | `mcp-slack` | networking | No |
| fetch | `@anthropic-ai/mcp-fetch` | networking | No |
| sequential-thinking | `@anthropic-ai/mcp-sequential-thinking` | ai | No |
| brave-search | `mcp-brave-search` | networking | No |

### 1.2 Per-Tool Management Within Servers

**File: New `src/components/mcp/mcp-tool-manager.tsx`**

When you expand an MCP server in the config, show a list of all its tools with toggles:

```
▼ desktop-control (8/12 tools enabled)
  ✓ screen_capture     — Take screenshots
  ✓ keyboard_type      — Type text
  ✓ keyboard_key       — Press key combos
  ✗ mouse_click        — Click mouse (disabled)
  ✗ mouse_drag         — Drag operations (disabled)
  ...
```

**How it works:**
- Each MCP server definition includes a `tools[]` array
- The McpConfig DB model's `configJson` gets an `allowedTools: string[]` field
- When the daemon starts Claude Code, it passes `--allowed-tools` for each server
- If `allowedTools` is empty/undefined, all tools are enabled (backwards compatible)

**Database change:**
- `McpConfig.configJson` already stores arbitrary JSON — add `allowedTools` array inside it

### 1.3 Tool Presets / Default Sets

**File: New `src/lib/mcp-presets.ts`**

Define tool preset profiles that users can one-click apply:

```typescript
export const MCP_PRESETS = {
  'full-developer': {
    name: 'Full Developer',
    description: 'All tools for autonomous coding',
    servers: ['filesystem', 'code-structure-analyzer', 'git-publisher', 'context7', 'playwright', 'agent-memory', 'claude-memory'],
  },
  'read-only-researcher': {
    name: 'Read-Only Researcher',
    description: 'Research and analysis, no write access',
    servers: ['filesystem', 'context7', 'agent-memory'],
    toolOverrides: {
      'filesystem': { allowedTools: ['read_file', 'list_directory', 'search_files'] }
    },
  },
  'browser-automator': {
    name: 'Browser Automator',
    description: 'Web browsing and desktop automation',
    servers: ['playwright', 'desktop-control', 'filesystem'],
  },
  'minimal': {
    name: 'Minimal',
    description: 'Just filesystem and memory',
    servers: ['filesystem', 'agent-memory'],
  },
}
```

### 1.4 Easy "Add New MCP Server" Flow

**File: `src/components/mcp/mcp-server-list.tsx`**

The current UI has categories + search + add dialog. Enhance it:

1. **Browse Library** — Grid of available servers with install counts, descriptions, tags
2. **Search** — Search by name, tag, category
3. **One-Click Add** — Select server → auto-fills config → toggle on
4. **Add Custom** — Paste JSON config or fill form (name, command, args, env)
5. **Import from npm** — Enter npm package name → auto-detect MCP server → add

**New API route: `src/app/api/mcp/library/route.ts`**
- GET — Returns full library (registry + any user-added custom servers)
- POST — Add a custom MCP server to the library (stored in DB)

**New DB model: `McpLibraryEntry`** (for user-added custom servers)

### 1.5 Global vs Per-Agent MCP Config

**File: `src/app/mcp/page.tsx`**

Currently MCP is configured per-agent. Add a global level:

- **Global defaults** — `/mcp` page sets which servers are enabled by default for ALL new agents
- **Per-agent overrides** — Agent settings page can override (add/remove/configure) for that specific agent
- **Sync** — "Reset to defaults" button on agent settings to re-sync with global

**File: New `src/app/api/mcp/defaults/route.ts`**
- GET/PUT — Global default MCP configuration

---

<a id="phase-2"></a>
## Phase 2: Multiple Sessions Per Agent

**Goal:** Each agent can have multiple Claude Code sessions (like browser tabs). Switch between them, run tasks in parallel.

### 2.1 Session Model Enhancement

**File: `prisma/schema.prisma`**

The Session model already exists but is minimal. Enhance it:

```prisma
model Session {
  id              String   @id @default(cuid())
  agentId         String
  name            String   @default("Main")
  claudeSessionId String?
  state           SessionState @default(IDLE)
  currentTask     String?  @db.Text
  workspaceId     String?  // which workspace this session is using
  createdAt       DateTime @default(now())
  endedAt         DateTime?
  lastActiveAt    DateTime @default(now())

  agent           Agent    @relation(fields: [agentId], references: [id], onDelete: Cascade)
  workspace       Workspace? @relation(fields: [workspaceId], references: [id])
  messages        ChatMessage[] // messages belong to a session

  @@index([agentId])
  @@index([agentId, state])
}

enum SessionState {
  IDLE
  WORKING
  ERROR
  STOPPED
}
```

### 2.2 Daemon Multi-Session Support

**File: `daemon/daemon.py`**

Currently the daemon manages one `claude_process`. Change to a dict:

```python
class PersistentEngineerDaemon:
    def __init__(self):
        # Change from:
        # self.claude_process = None
        # self.current_task = None
        # self.session_id = None

        # To:
        self.sessions: Dict[str, SessionInfo] = {}
        self.active_session_id: Optional[str] = None
        self.max_concurrent_sessions: int = 3

class SessionInfo:
    session_id: str
    name: str
    claude_process: Optional[subprocess.Popen]
    current_task: Optional[str]
    state: str  # IDLE, WORKING, ERROR
    workspace_path: Optional[str]
```

**New Redis channels per session:**
```
agent:{agent_id}:session:{session_id}:events
agent:{agent_id}:session:{session_id}:commands
```

**New commands:**
- `create_session` — Create a new session (name, workspace)
- `switch_session` — Switch active session
- `close_session` — End a session
- `list_sessions` — Return all sessions and their states

### 2.3 Web UI Session Switcher

**File: `src/app/agents/[id]/page.tsx`**

Add a session tab bar at the top of the agent detail page:

```
[+ New Session]  | Main (working) | Research (idle) | Debug (idle) |
─────────────────────────────────────────────────────────────────────
[Chat] [Terminal] [VNC] [Teams] [Settings]
```

Each session tab shows:
- Session name (editable)
- State indicator (dot color)
- Close button (X)
- Current task preview

**New component: `src/components/agents/session-tabs.tsx`**

**API routes:**
- `POST /api/agents/[id]/sessions` — Create session
- `GET /api/agents/[id]/sessions` — List sessions
- `DELETE /api/agents/[id]/sessions/[sid]` — Close session
- `POST /api/agents/[id]/sessions/[sid]/activate` — Switch to session

### 2.4 Per-Session Chat & Terminal

**File: `src/components/agents/chat-view.tsx`**

ChatView needs a `sessionId` prop. Messages are filtered by session:

```typescript
// Change from:
// GET /api/agents/{agentId}/messages
// To:
// GET /api/agents/{agentId}/messages?sessionId={sessionId}
```

Same for terminal output — each session has its own CLI lines stream.

---

<a id="phase-3"></a>
## Phase 3: Cron Jobs & Scheduled Tasks

**Goal:** Run tasks on schedule. Full cron expression support with retry, cooldown, execution logging.

### 3.1 Database Models

```prisma
model CronJob {
  id            String    @id @default(cuid())
  name          String
  description   String?
  agentId       String
  enabled       Boolean   @default(true)

  // Schedule
  scheduleType  ScheduleType  // INTERVAL, DAILY, WEEKLY, MONTHLY, CRON, ONE_TIME
  cronExpression String?      // "0 9 * * *"
  intervalMinutes Int?        // for INTERVAL type
  timezone      String   @default("UTC")

  // Action
  actionType    CronActionType  // PROMPT_AGENT, SEND_MESSAGE, START_AGENT, STOP_AGENT, RESTART_AGENT
  actionPayload Json            // { "content": "Run daily tests", "sessionId": "..." }

  // Retry
  retryOnFailure Boolean @default(false)
  maxRetries     Int     @default(3)
  cooldownMinutes Int    @default(0)

  // State
  lastRunAt     DateTime?
  nextRunAt     DateTime?
  runCount      Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  agent         Agent    @relation(fields: [agentId], references: [id], onDelete: Cascade)
  logs          CronJobLog[]

  @@index([agentId])
  @@index([enabled, nextRunAt])
}

model CronJobLog {
  id        String   @id @default(cuid())
  cronJobId String
  status    String   // "success", "failed", "skipped"
  output    String?  @db.Text
  error     String?  @db.Text
  duration  Int?     // milliseconds
  startedAt DateTime @default(now())

  cronJob   CronJob  @relation(fields: [cronJobId], references: [id], onDelete: Cascade)

  @@index([cronJobId, startedAt])
}

enum ScheduleType {
  INTERVAL
  DAILY
  WEEKLY
  MONTHLY
  CRON
  ONE_TIME
}

enum CronActionType {
  PROMPT_AGENT
  SEND_MESSAGE
  START_AGENT
  STOP_AGENT
  RESTART_AGENT
}
```

### 3.2 Scheduler Service

**New file: `src/lib/scheduler/cron-service.ts`**

```typescript
// Uses node-cron or bull/bullmq for reliable job scheduling
// On app startup:
// 1. Load all enabled CronJobs from DB
// 2. Calculate nextRunAt for each
// 3. Schedule them with node-cron
//
// On trigger:
// 1. Check if agent is available (skip if offline + configured to skip)
// 2. Execute action (send task, start agent, etc.)
// 3. Create CronJobLog entry
// 4. Update lastRunAt, runCount, nextRunAt
// 5. Handle retry if failed
```

### 3.3 UI: Schedules Page

**New file: `src/app/schedules/page.tsx`**

Layout:
```
┌──────────────────────────────────────────────────┐
│ Schedules                           [+ New Job]  │
├──────────────────────────────────────────────────┤
│ [All] [Active] [Paused]    Search: [________]    │
├──────────────────────────────────────────────────┤
│ ┌─ Daily Test Suite ─────────────── Agent: Bob ─┐│
│ │ ● Active  │ Every day at 9:00 AM UTC          ││
│ │ Next run: 2026-02-12 09:00  │ Runs: 47        ││
│ │ Action: Prompt Agent                          ││
│ │ [Edit] [Pause] [Run Now] [Logs]               ││
│ └───────────────────────────────────────────────┘│
│ ┌─ Weekly Deploy ────────────── Agent: Charlie ─┐│
│ │ ...                                            ││
│ └───────────────────────────────────────────────┘│
└──────────────────────────────────────────────────┘
```

**New sidebar item:** Add "Schedules" with Clock icon between Mission Control and MCP Servers.

### 3.4 API Routes

```
GET    /api/cron-jobs              — List all cron jobs
POST   /api/cron-jobs              — Create cron job
GET    /api/cron-jobs/[id]         — Get cron job details
PUT    /api/cron-jobs/[id]         — Update cron job
DELETE /api/cron-jobs/[id]         — Delete cron job
POST   /api/cron-jobs/[id]/run     — Run now (manual trigger)
POST   /api/cron-jobs/[id]/toggle  — Enable/disable
GET    /api/cron-jobs/[id]/logs    — Get execution logs
```

---

<a id="phase-4"></a>
## Phase 4: Git Webhooks

**Goal:** Push to repo → agent automatically builds/tests/deploys. PR opened → agent reviews. Full GitHub webhook support.

### 4.1 Database Models

```prisma
model GitHubWebhook {
  id            String   @id @default(cuid())
  name          String
  agentId       String
  enabled       Boolean  @default(true)

  // GitHub config
  repoUrl       String           // "https://github.com/user/repo"
  webhookSecret String           // HMAC-SHA256 secret for verification
  events        String[]         // ["push", "pull_request", "issues"]
  branchFilter  String?          // regex: "main|develop|feature/.*"

  // Action
  actionType    WebhookActionType  // PROMPT_AGENT, SEND_MESSAGE
  messageTemplate String @db.Text  // "New push to {repo} on {branch} by {sender}: {commits}"

  // Stats
  triggerCount  Int      @default(0)
  lastTriggeredAt DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  agent         Agent    @relation(fields: [agentId], references: [id], onDelete: Cascade)
  logs          WebhookLog[]

  @@index([agentId])
}

model WebhookLog {
  id          String   @id @default(cuid())
  webhookId   String
  event       String       // "push", "pull_request.opened"
  payload     Json         // raw GitHub payload (trimmed)
  status      String       // "success", "failed", "ignored"
  renderedMessage String?  @db.Text
  error       String?
  createdAt   DateTime @default(now())

  webhook     GitHubWebhook @relation(fields: [webhookId], references: [id], onDelete: Cascade)

  @@index([webhookId, createdAt])
}

enum WebhookActionType {
  PROMPT_AGENT
  SEND_MESSAGE
}
```

### 4.2 Webhook Endpoint

**New file: `src/app/api/webhooks/github/route.ts`**

```typescript
// POST /api/webhooks/github?id={webhookId}
//
// 1. Verify HMAC-SHA256 signature (X-Hub-Signature-256 header)
// 2. Parse event type (X-GitHub-Event header)
// 3. Find matching webhook config by ID
// 4. Check if event is in webhook's events list
// 5. Check branch filter (if push/PR, match against branchFilter regex)
// 6. Render message template with GitHub variables:
//    {event}, {action}, {repo}, {branch}, {sender}, {url},
//    {title}, {body}, {number}, {commits}
// 7. Send task to agent via Redis
// 8. Create WebhookLog entry
```

### 4.3 UI: Webhook Config Page

Integrated into the Schedules/Automation page as a tab:

```
[Cron Jobs] [Git Webhooks] [Event Triggers] [Execution Logs]
```

Webhook creation form:
- Repository URL
- Webhook secret (auto-generated with copy button)
- Event checkboxes: push, pull_request, issues, issue_comment, release, workflow_run, etc.
- Branch filter (regex input)
- Target agent (dropdown)
- Message template (textarea with variable autocomplete)
- Webhook URL to copy: `https://your-domain/api/webhooks/github?id={id}`

### 4.4 API Routes

```
GET    /api/webhooks              — List all webhooks
POST   /api/webhooks              — Create webhook
GET    /api/webhooks/[id]         — Get webhook details
PUT    /api/webhooks/[id]         — Update webhook
DELETE /api/webhooks/[id]         — Delete webhook
POST   /api/webhooks/[id]/test    — Send test payload
GET    /api/webhooks/[id]/logs    — Get delivery logs
```

---

<a id="phase-5"></a>
## Phase 5: Event-Driven Triggers

**Goal:** "When Agent A finishes → trigger Agent B". Event-condition-action system with debouncing.

### 5.1 Database Model

```prisma
model EventTrigger {
  id            String   @id @default(cuid())
  name          String
  description   String?
  enabled       Boolean  @default(true)

  // Event source
  eventType     TriggerEventType
  sourceAgentId String?          // specific agent, or null = any agent

  // Condition (optional JSON filter)
  condition     Json?            // e.g. { "state": "ERROR" } or { "branch": "main" }

  // Action
  targetAgentId String
  actionType    TriggerActionType
  actionPayload Json             // { "content": "Agent {source_agent} finished. Review results." }

  // Debouncing
  cooldownSeconds Int  @default(0)
  delaySeconds    Int  @default(0)

  // Stats
  triggerCount  Int      @default(0)
  lastTriggeredAt DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  logs          TriggerLog[]

  @@index([eventType, enabled])
}

model TriggerLog {
  id          String   @id @default(cuid())
  triggerId   String
  eventType   String
  sourceAgent String?
  status      String   // "fired", "skipped_cooldown", "skipped_condition", "failed"
  renderedAction String? @db.Text
  createdAt   DateTime @default(now())

  trigger     EventTrigger @relation(fields: [triggerId], references: [id], onDelete: Cascade)

  @@index([triggerId, createdAt])
}

enum TriggerEventType {
  AGENT_ONLINE
  AGENT_OFFLINE
  AGENT_STARTED_WORKING
  AGENT_FINISHED_WORKING
  AGENT_ERROR
  AGENT_STATE_CHANGED
  TASK_COMPLETED
  TASK_FAILED
  MESSAGE_RECEIVED
  SESSION_STARTED
  SESSION_ENDED
  CRON_JOB_COMPLETED
  CRON_JOB_FAILED
  WEBHOOK_RECEIVED
  CREDENTIAL_EXPIRED
  CONTAINER_HEALTH_FAILED
}

enum TriggerActionType {
  PROMPT_AGENT
  SEND_MESSAGE
  START_AGENT
  STOP_AGENT
  RESTART_AGENT
  RUN_CRON_JOB
}
```

### 5.2 Trigger Engine

**New file: `src/lib/triggers/trigger-engine.ts`**

```typescript
// Singleton service that:
// 1. Subscribes to Redis events for all agents
// 2. On each event:
//    a. Find matching triggers (by eventType, sourceAgentId, enabled)
//    b. Evaluate condition (JSON match against event data)
//    c. Check cooldown (lastTriggeredAt + cooldownSeconds > now? skip)
//    d. Apply delay (setTimeout if delaySeconds > 0)
//    e. Execute action (send task, start agent, etc.)
//    f. Log to TriggerLog
```

### 5.3 UI: Event Trigger Builder

Visual condition builder:

```
┌─ New Event Trigger ──────────────────────────────┐
│                                                    │
│  WHEN  [Agent finishes working ▼]                 │
│  FROM  [Any agent ▼] or [Specific: Agent A ▼]    │
│  IF    [State equals "IDLE" ▼]  (optional)       │
│  THEN  [Prompt Agent ▼] → [Agent B ▼]            │
│        Message: "Agent {source_agent} finished    │
│        task: {task}. Please review."              │
│                                                    │
│  ⏱ Cooldown: [5] minutes  Delay: [0] seconds     │
│                                                    │
│  [Cancel]                      [Create Trigger]   │
└──────────────────────────────────────────────────┘
```

---

<a id="phase-6"></a>
## Phase 6: Inter-Agent Messaging & Teams

**Goal:** Agents can DM each other, share results, coordinate. Persistent message history. Team-based messaging.

### 6.1 Agent Network Enhancement

The daemon already has agent-network MCP and basic inter-agent messaging. Enhance with:

**New DB models:**

```prisma
model AgentMessage {
  id          String   @id @default(cuid())
  fromAgentId String
  toAgentId   String?       // null = broadcast
  teamId      String?       // if team message
  content     String   @db.Text
  metadata    Json     @default("{}")
  readAt      DateTime?
  createdAt   DateTime @default(now())

  @@index([toAgentId, createdAt])
  @@index([teamId, createdAt])
  @@index([fromAgentId, createdAt])
}

model Team {
  id          String   @id @default(cuid())
  name        String
  description String?
  color       String   @default("#3B82F6")
  agentIds    String[]     // array of agent IDs
  sharedCreds Json     @default("{}")  // shared credentials for the team
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([name])
}
```

### 6.2 Message Persistence Layer

**New file: `src/lib/agent-network/message-service.ts`**

```typescript
// Listens to Redis for agent:*:events messages
// Persists DMs and team messages to AgentMessage table
// Provides API for message history, unread counts
// Bridges to WebSocket for real-time delivery to web UI
```

### 6.3 UI: Agent Inbox

**New component: `src/components/agents/agent-inbox.tsx`**

Within agent detail page, add an "Inbox" tab showing:
- Direct messages from other agents
- Team messages
- Unread count badge
- Reply functionality (sends message via daemon)

### 6.4 UI: Team Management Page

**New page: `src/app/teams/page.tsx`**

```
┌─ Teams ─────────────────────── [+ Create Team] ─┐
│                                                    │
│  ┌─ Frontend Team ───── 3 agents ── 2 online ──┐ │
│  │  🟢 Agent A  🟢 Agent B  ⚫ Agent C          │ │
│  │  [Send Group Message] [Manage] [Credentials] │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌─ Backend Team ───── 2 agents ── 2 online ───┐ │
│  │  🟢 Agent D  🔵 Agent E                      │ │
│  └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

<a id="phase-7"></a>
## Phase 7: Agent Groups & Shared Credentials

**Goal:** Organize agents into groups with shared encrypted credentials. Group-scoped operations.

### 7.1 Group Credential Management

**New file: `src/lib/credentials/credential-service.ts`**

```typescript
// Encrypted credential storage per group
// Uses AES-256-GCM encryption (key from env var CREDENTIAL_ENCRYPTION_KEY)
//
// Functions:
// - setGroupCredential(groupId, key, value) — encrypt and store
// - getGroupCredential(groupId, key) — decrypt and return
// - listGroupCredentials(groupId) — list keys (not values)
// - deleteGroupCredential(groupId, key) — remove
// - injectCredentials(agentId) — inject all group creds into agent container
```

### 7.2 UI: Credential Manager

**New component: `src/components/groups/credential-manager.tsx`**

Per-group credential editor:
```
┌─ Credentials: Frontend Team ────────────────────┐
│                                                    │
│  GITHUB_TOKEN      ••••••••••••  [👁] [✏️] [🗑]  │
│  NPM_TOKEN         ••••••••••••  [👁] [✏️] [🗑]  │
│  VERCEL_TOKEN      ••••••••••••  [👁] [✏️] [🗑]  │
│                                                    │
│  [+ Add Credential]                                │
└──────────────────────────────────────────────────┘
```

---

<a id="phase-8"></a>
## Phase 8: GitHub OAuth

**Goal:** Login with GitHub, browse repos, auto-provide token for private repos.

### 8.1 NextAuth.js Integration

**New file: `src/app/api/auth/[...nextauth]/route.ts`**

```typescript
// NextAuth.js with GitHub provider
// Scopes: read:user, repo
// Stores: GitHub access token in session
// Uses: Token for workspace repo cloning and webhook setup
```

**New file: `src/lib/auth.ts`**

```typescript
// Auth utilities
// - getSession() — get current user session
// - requireAuth() — middleware for protected routes
// - getGitHubToken() — extract GitHub token from session
```

### 8.2 UI Changes

- Add login page: `src/app/login/page.tsx`
- Add auth guard to layout: redirect to /login if not authenticated
- Show user avatar + name in sidebar footer
- "Connect GitHub" button in settings

### 8.3 Repo Browser

**New component: `src/components/workspaces/repo-browser.tsx`**

When adding a workspace:
- List user's GitHub repos (using GitHub API + OAuth token)
- Search/filter repos
- One-click clone: selects repo URL + auto-injects token for private repos

---

<a id="phase-9"></a>
## Phase 9: Dashboard & Monitoring

**Goal:** Dashboard stats, system health, activity timeline, real-time monitoring.

### 9.1 Dashboard Stats Cards

**File: `src/app/dashboard/page.tsx`**

Add a stats row at the top:

```
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│ Total: 8 │ │ Active: 3│ │ Idle: 4  │ │ Error: 1 │ │ Tasks    │
│ Agents   │ │ Working  │ │ Ready    │ │ Need Attn│ │ Today: 23│
└──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘
```

**API: `src/app/api/dashboard/stats/route.ts`**

```typescript
// Returns:
// { totalAgents, activeAgents, idleAgents, errorAgents, offlineAgents,
//   tasksToday, tasksThisWeek, messagesTotal, cronJobsActive, triggersActive }
```

### 9.2 Activity Timeline

**New component: `src/components/dashboard/activity-timeline.tsx`**

```
Recent Activity
─────────────────────────────
🔵 Agent A started working on "Fix auth bug"          2 min ago
🟢 Agent B completed task "Deploy to staging"          5 min ago
⏰ Cron: "Daily Tests" ran successfully                 15 min ago
🔴 Agent C encountered error: "Build failed"           22 min ago
🔗 Webhook: Push to main/frontend by @user             30 min ago
```

### 9.3 Monitoring Dashboard

**New page: `src/app/monitoring/page.tsx`**

```
┌─────────────────────────────────────────────────────┐
│ System Health: 87%  ████████████████░░░              │
├─────────────────────────────────────────────────────┤
│ Agent Status Grid                                    │
│  🟢 A  🔵 B  🟢 C  🔴 D  ⚫ E  🟡 F  🟢 G  🔵 H │
├─────────────────────────────────────────────────────┤
│ Quick Metrics                                        │
│  Tasks/hr: 12  │  Avg Duration: 4.2m  │  Uptime: 99%│
├─────────────────────────────────────────────────────┤
│ Active Alerts                                        │
│  ⚠️ Agent D: Container memory at 92%                 │
│  ⚠️ Credential expiring for Frontend Team in 2 days  │
├─────────────────────────────────────────────────────┤
│ Resource Usage (per-agent)                            │
│  Agent A: CPU 12% │ RAM 340MB │ Net 2.1MB/s          │
│  Agent B: CPU 45% │ RAM 1.2GB │ Net 0.3MB/s          │
└─────────────────────────────────────────────────────┘
```

### 9.4 Auto-Refresh

**File: `src/hooks/use-agent-events.ts`**

Already uses WebSocket for real-time events. Add:
- Dashboard auto-refresh every 10s for stats
- Agent cards auto-update state via WebSocket events
- Monitoring page polls container stats every 5s

---

<a id="phase-10"></a>
## Phase 10: UI Polish & Power Features

### 10.1 Thinking Indicator

**File: `src/components/agents/chat-view.tsx`**

When agent state is WORKING:
```
┌──────────────────────────────────────┐
│ 🤖 Agent is thinking...              │
│ ███░░░░░░░░░  (pulsing animation)   │
└──────────────────────────────────────┘
```

Detect via WebSocket events: when `state_change` → `WORKING`, show indicator. When `assistant_message` arrives, hide it.

### 10.2 Screenshot in Chat

**File: `src/components/agents/chat-view.tsx`**

When a screenshot event arrives via WebSocket:
```typescript
// Event: { type: "screenshot", data: { base64: "...", timestamp: "..." } }
// Render inline:
<img src={`data:image/png;base64,${event.data.base64}`} />
```

Also add a "Request Screenshot" button in the chat input area.

### 10.3 Wire Up Workspace API Routes

**Files:**
- `src/app/api/agents/[id]/workspaces/route.ts` — GET (list), POST (create)
- `src/app/api/agents/[id]/workspaces/[wid]/route.ts` — PUT (update), DELETE
- `src/app/api/agents/[id]/workspaces/[wid]/activate/route.ts` — POST (set active)

These connect to Prisma Workspace model and send workspace commands to daemon via Redis.

### 10.4 Cross-Workspace Task Dialog

**New component: `src/components/agents/cross-workspace-dialog.tsx`**

Dialog for sending a task that spans multiple workspaces:
```
Cross-Workspace Task
─────────────────────
Target workspaces:
  ✓ frontend (React app)
  ✓ backend (Node.js API)
  ○ shared-libs

Task: "Add user profile endpoint in backend and
       profile page in frontend"

[Cancel]                    [Send Task]
```

Uses the daemon's `/cross-workspace-loop` command.

### 10.5 Message Templating

**New file: `src/lib/templates/message-renderer.ts`**

Shared template engine for cron jobs, triggers, and webhooks:

```typescript
// Variables available:
// General: {date}, {time}, {datetime}, {agent_name}, {agent_id}
// Agent events: {event_type}, {old_state}, {new_state}, {error_message}
// GitHub: {event}, {action}, {repo}, {branch}, {sender}, {url}, {title}, {body}, {number}, {commits}
// Cron: {job_name}, {schedule}, {run_count}
//
// Usage: renderTemplate("Push to {repo} by {sender}", context)
```

---

<a id="phase-11"></a>
## Phase 11: Stability & Infrastructure

### 11.1 Container Resource Limits

**File: `src/lib/docker.ts`**

Add to `createAgentContainer()`:
```typescript
HostConfig: {
  // ... existing config
  Memory: 4 * 1024 * 1024 * 1024,  // 4GB default
  NanoCpus: 2 * 1e9,                // 2 CPUs default
  PidsLimit: 512,
  // Configurable via agent settings
}
```

### 11.2 Container Health Checks

**File: `src/lib/docker.ts`**

```typescript
Healthcheck: {
  Test: ['CMD', 'curl', '-f', 'http://localhost:8080/health'],
  Interval: 30 * 1e9,  // 30s
  Timeout: 10 * 1e9,   // 10s
  Retries: 3,
  StartPeriod: 60 * 1e9,  // 60s
}
```

### 11.3 Message Cleanup / Archival

**New file: `src/lib/maintenance/cleanup-service.ts`**

```typescript
// Runs daily:
// 1. Archive ChatMessages older than 30 days (move to archive table or export to file)
// 2. Clean up CronJobLog entries older than 90 days
// 3. Clean up WebhookLog entries older than 90 days
// 4. Clean up TriggerLog entries older than 90 days
// 5. Prune Redis event channels for deleted agents
```

### 11.4 Redis Connection Recovery

**File: `src/lib/redis.ts`**

Add reconnection logic:
```typescript
// On disconnect: attempt reconnect every 5s, max 10 retries
// On reconnect: re-subscribe to all channels
// Publish "redis_reconnected" event when recovered
```

### 11.5 Structured Logging

**New file: `src/lib/logger.ts`**

```typescript
// Pino or Winston logger with:
// - JSON structured output
// - Log levels: error, warn, info, debug
// - Context: agentId, sessionId, requestId
// - Output: stdout (for Docker log collection)
```

---

<a id="db-schema"></a>
## Database Schema Changes (All Phases)

### New Models Summary

| Model | Phase | Purpose |
|-------|-------|---------|
| `McpLibraryEntry` | 1 | User-added custom MCP servers |
| `McpDefault` | 1 | Global default MCP configuration |
| `CronJob` | 3 | Scheduled tasks |
| `CronJobLog` | 3 | Cron execution history |
| `GitHubWebhook` | 4 | Webhook configurations |
| `WebhookLog` | 4 | Webhook delivery logs |
| `EventTrigger` | 5 | Event-condition-action rules |
| `TriggerLog` | 5 | Trigger execution logs |
| `AgentMessage` | 6 | Inter-agent message history |
| `Team` | 6 | Agent team/group definitions |
| `User` | 8 | GitHub OAuth users |
| `Account` | 8 | NextAuth.js account links |

### Modified Models

| Model | Phase | Changes |
|-------|-------|---------|
| `Agent` | 0, 7 | Add `authMode`, `groupId` |
| `Session` | 2 | Add `name`, `state`, `currentTask`, `workspaceId`, `lastActiveAt` |
| `ChatMessage` | 2 | Add `sessionId` |
| `McpConfig` | 1 | `configJson` gains `allowedTools: string[]` |

### New Enums

```prisma
enum ScheduleType { INTERVAL, DAILY, WEEKLY, MONTHLY, CRON, ONE_TIME }
enum CronActionType { PROMPT_AGENT, SEND_MESSAGE, START_AGENT, STOP_AGENT, RESTART_AGENT }
enum WebhookActionType { PROMPT_AGENT, SEND_MESSAGE }
enum TriggerEventType { AGENT_ONLINE, AGENT_OFFLINE, AGENT_STARTED_WORKING, ... }
enum TriggerActionType { PROMPT_AGENT, SEND_MESSAGE, START_AGENT, STOP_AGENT, RESTART_AGENT, RUN_CRON_JOB }
enum SessionState { IDLE, WORKING, ERROR, STOPPED }
enum AuthMode { SUBSCRIPTION, API_KEY }
```

---

<a id="file-map"></a>
## File Map: What Gets Created/Modified

### New Files (Web)

```
src/app/schedules/page.tsx              — Cron + Triggers + Webhooks UI
src/app/teams/page.tsx                  — Team management
src/app/monitoring/page.tsx             — System health dashboard
src/app/login/page.tsx                  — GitHub OAuth login
src/app/api/auth/[...nextauth]/route.ts — NextAuth.js
src/app/api/cron-jobs/                  — Cron CRUD API
src/app/api/webhooks/                   — Webhook CRUD + GitHub endpoint
src/app/api/triggers/                   — Trigger CRUD API
src/app/api/teams/                      — Team CRUD API
src/app/api/dashboard/stats/route.ts    — Dashboard statistics
src/app/api/agents/[id]/sessions/       — Session management API
src/app/api/agents/[id]/workspaces/     — Workspace CRUD API
src/app/api/mcp/library/route.ts        — MCP library browsing
src/app/api/mcp/defaults/route.ts       — Global MCP defaults

src/lib/scheduler/cron-service.ts       — Cron job scheduler
src/lib/triggers/trigger-engine.ts      — Event trigger engine
src/lib/agent-network/message-service.ts— Message persistence
src/lib/credentials/credential-service.ts— Encrypted credentials
src/lib/templates/message-renderer.ts   — Message template engine
src/lib/maintenance/cleanup-service.ts  — Data cleanup/archival
src/lib/auth.ts                         — Auth utilities
src/lib/logger.ts                       — Structured logging
src/lib/mcp-presets.ts                  — MCP tool presets

src/components/agents/session-tabs.tsx   — Session switcher
src/components/agents/agent-inbox.tsx    — Inter-agent messages
src/components/agents/cross-workspace-dialog.tsx
src/components/mcp/mcp-tool-manager.tsx — Per-tool toggles
src/components/mcp/mcp-library-browser.tsx — Browse & add tools
src/components/groups/credential-manager.tsx
src/components/dashboard/activity-timeline.tsx
src/components/dashboard/stats-cards.tsx
src/components/monitoring/health-grid.tsx
src/components/monitoring/resource-chart.tsx
```

### Modified Files (Web)

```
prisma/schema.prisma                    — All new models + enums
src/lib/docker.ts                       — ~/.claude mount, resource limits, health checks
src/lib/agents/agent-service.ts         — Auth mode, session management
src/lib/mcp-registry.ts                 — Expanded library with tools
src/components/layout/sidebar.tsx        — New nav items
src/components/agents/create-agent-dialog.tsx — Auth mode toggle
src/components/agents/chat-view.tsx      — Thinking indicator, screenshots, sessions
src/components/agents/agent-card.tsx     — Credential warning badge
src/components/mcp/mcp-server-list.tsx   — Library integration
src/app/dashboard/page.tsx              — Stats cards, activity timeline
src/hooks/use-agent-events.ts           — New event types
```

### Modified Files (Daemon)

```
daemon/daemon.py                        — Multi-session, credential health, claude updates
daemon-entrypoint.sh                    — Claude auto-update, credential watcher
```

---

## Implementation Priority

| Priority | Phase | Effort | Impact |
|----------|-------|--------|--------|
| 1 | **Phase 0** — Claude Subscription Auth | Small | Critical — Makes agents usable with subscription |
| 2 | **Phase 1** — MCP Tool Library | Medium | High — Core feature for tool management |
| 3 | **Phase 9** — Dashboard & Monitoring | Small-Medium | High — Visibility into what's happening |
| 4 | **Phase 10.3** — Workspace API Routes | Small | High — Unblocks existing UI |
| 5 | **Phase 3** — Cron Jobs | Medium | High — Automation is game-changing |
| 6 | **Phase 5** — Event Triggers | Medium | High — Agent coordination |
| 7 | **Phase 2** — Multiple Sessions | Medium-Large | Medium-High — Power user feature |
| 8 | **Phase 4** — Git Webhooks | Medium | Medium-High — CI/CD integration |
| 9 | **Phase 6** — Inter-Agent Messaging | Medium | Medium — Team coordination |
| 10 | **Phase 8** — GitHub OAuth | Small-Medium | Medium — Better UX for repos |
| 11 | **Phase 7** — Agent Groups & Creds | Medium | Medium — Organization |
| 12 | **Phase 11** — Stability & Infrastructure | Medium | Foundation — Should run alongside other phases |
| 13 | **Phase 10** — UI Polish | Small per item | Polish — Do incrementally |

---

## Quick Start: What to Build First

**Sprint 1 (High impact, low effort):**
1. Phase 0.1 — Mount `~/.claude` into containers (1 file change in docker.ts)
2. Phase 0.4 — Auth mode toggle in create dialog
3. Phase 9.1 — Dashboard stats cards
4. Phase 10.1 — Thinking indicator
5. Phase 10.3 — Workspace API routes

**Sprint 2 (Core platform features):**
1. Phase 1.1-1.2 — MCP library + per-tool management
2. Phase 1.3 — Tool presets
3. Phase 0.2-0.3 — Credential refresh + Claude auto-update

**Sprint 3 (Automation engine):**
1. Phase 3 — Cron jobs (full)
2. Phase 5 — Event triggers (full)
3. Phase 10.5 — Message templating (shared by both)

**Sprint 4 (Integration & collaboration):**
1. Phase 4 — Git webhooks
2. Phase 6 — Inter-agent messaging
3. Phase 2 — Multiple sessions

**Sprint 5 (Polish & scale):**
1. Phase 7 — Agent groups & credentials
2. Phase 8 — GitHub OAuth
3. Phase 9.3 — Full monitoring dashboard
4. Phase 11 — Stability improvements

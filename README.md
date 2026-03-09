# PersistentEngineerV2Web

> **February 2026** | Archived | MIT License

Full-featured web platform for managing persistent autonomous Claude Code agents. Built with Next.js 16, Prisma, and Redis, this is the V2 rewrite with teams, webhooks, cron jobs, MCP server management, and multi-session support.

## Features

- **Agent Management** -- Create, configure, and monitor Docker-based Claude Code agents
- **Real-time Dashboard** -- Live agent status, activity feed, and resource stats via WebSocket
- **Multi-Session** -- Multiple conversation sessions per agent with session switching
- **Team Coordination** -- Agent teams with shared tasks and inter-agent messaging (inbox system)
- **MCP Server Library** -- Browse, configure, and attach MCP servers to agents from a built-in registry
- **Webhooks** -- GitHub webhook integration for event-driven agent triggers
- **Cron Jobs** -- Schedule recurring tasks for agents
- **Triggers** -- Custom trigger rules (file watch, webhook, schedule) to automate agent actions
- **Workspace Management** -- Git repo cloning, branch management, workspace switching per agent
- **GitHub OAuth** -- Link GitHub accounts for repo access
- **Remote Servers** -- SSH into remote machines from agent containers
- **Terminal & Diff Views** -- xterm.js terminal, code diff viewer

## Tech Stack

- Next.js 16 / React 19 / TypeScript
- Prisma (PostgreSQL)
- Redis (pub/sub + caching)
- Dockerode (container orchestration)
- WebSocket server (real-time updates)
- Tailwind CSS 4 + shadcn/ui
- Zustand (state management)

## Setup

1. Copy `.env.example` to `.env`
2. Run with Docker Compose:

```bash
docker-compose up --build
```

Or run locally:

```bash
npm install
npx prisma migrate deploy
npm run dev:all  # starts Next.js + WebSocket server
```

Dashboard at `http://localhost:3000`, WebSocket at `ws://localhost:3001`.

## Status

**Archived.** This was an internal tool for managing persistent coding agents.

## License

MIT

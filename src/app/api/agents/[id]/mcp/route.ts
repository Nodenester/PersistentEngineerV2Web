import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAgent } from '@/lib/agents/agent-service'
import type { Prisma } from '@prisma/client'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const configs = await prisma.mcpConfig.findMany({
      where: { agentId: id },
      orderBy: { serverName: 'asc' },
    })

    return NextResponse.json(configs)
  } catch (err) {
    console.error('[API] GET /agents/[id]/mcp error:', err)
    return NextResponse.json(
      { error: 'Failed to get MCP configs' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const agent = await getAgent(id)
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    if (!Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Body must be an array of MCP configs' },
        { status: 400 }
      )
    }

    const results = await Promise.all(
      body.map(
        async (config: {
          serverName: string
          configJson: Record<string, unknown>
          enabled: boolean
        }) => {
          if (!config.serverName) {
            throw new Error('serverName is required for each config')
          }

          return prisma.mcpConfig.upsert({
            where: {
              agentId_serverName: {
                agentId: id,
                serverName: config.serverName,
              },
            },
            create: {
              agentId: id,
              serverName: config.serverName,
              configJson: (config.configJson || {}) as Prisma.InputJsonValue,
              enabled: config.enabled ?? true,
            },
            update: {
              configJson: (config.configJson || {}) as Prisma.InputJsonValue,
              enabled: config.enabled ?? true,
            },
          })
        }
      )
    )

    return NextResponse.json(results)
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update MCP configs'
    console.error('[API] PUT /agents/[id]/mcp error:', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

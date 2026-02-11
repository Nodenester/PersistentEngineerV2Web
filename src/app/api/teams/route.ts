import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const teams = await prisma.team.findMany({
      include: {
        agents: {
          select: { id: true, name: true, state: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const result = teams.map((team) => ({
      ...team,
      agentCount: team.agents.length,
      onlineCount: team.agents.filter((a) => a.state !== 'OFFLINE').length,
    }))

    return NextResponse.json(result)
  } catch (err) {
    console.error('[API] GET /teams error:', err)
    return NextResponse.json({ error: 'Failed to list teams' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, color, agentIds } = body

    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    const team = await prisma.team.create({
      data: {
        name,
        description: description || null,
        color: color || '#3B82F6',
      },
    })

    // Assign agents to this team
    if (agentIds && agentIds.length > 0) {
      await prisma.agent.updateMany({
        where: { id: { in: agentIds } },
        data: { teamId: team.id },
      })
    }

    const result = await prisma.team.findUnique({
      where: { id: team.id },
      include: {
        agents: { select: { id: true, name: true, state: true } },
      },
    })

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    console.error('[API] POST /teams error:', err)
    return NextResponse.json({ error: 'Failed to create team' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        agents: {
          select: { id: true, name: true, state: true, mode: true, createdAt: true },
        },
      },
    })

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...team,
      agentCount: team.agents.length,
      onlineCount: team.agents.filter((a) => a.state !== 'OFFLINE').length,
    })
  } catch (err) {
    console.error('[API] GET /teams/[id] error:', err)
    return NextResponse.json({ error: 'Failed to get team' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, description, color, agentIds } = body

    const existing = await prisma.team.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    await prisma.team.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(color !== undefined && { color }),
      },
    })

    // Handle agent membership changes
    if (agentIds !== undefined) {
      // Remove all current agents from this team
      await prisma.agent.updateMany({
        where: { teamId: id },
        data: { teamId: null },
      })

      // Assign new agents
      if (agentIds.length > 0) {
        await prisma.agent.updateMany({
          where: { id: { in: agentIds } },
          data: { teamId: id },
        })
      }
    }

    const result = await prisma.team.findUnique({
      where: { id },
      include: {
        agents: { select: { id: true, name: true, state: true } },
      },
    })

    return NextResponse.json(result)
  } catch (err) {
    console.error('[API] PUT /teams/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update team' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const existing = await prisma.team.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Unset all agents' teamId first
    await prisma.agent.updateMany({
      where: { teamId: id },
      data: { teamId: null },
    })

    await prisma.team.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /teams/[id] error:', err)
    return NextResponse.json({ error: 'Failed to delete team' }, { status: 500 })
  }
}

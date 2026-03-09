import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const workspace = await prisma.agentWorkspace.findUnique({
      where: { id },
      include: {
        agents: { select: { id: true, name: true, state: true, mode: true } },
        gitAccounts: { select: { id: true, provider: true, username: true, avatarUrl: true } },
        _count: { select: { agents: true, gitAccounts: true } },
      },
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    return NextResponse.json(workspace)
  } catch (err) {
    console.error('[API] GET /workspaces/[id] error:', err)
    return NextResponse.json({ error: 'Failed to get workspace' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, description, icon, color, settings } = body

    const workspace = await prisma.agentWorkspace.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(icon !== undefined && { icon }),
        ...(color !== undefined && { color }),
        ...(settings !== undefined && { settings }),
      },
    })

    return NextResponse.json(workspace)
  } catch (err) {
    console.error('[API] PUT /workspaces/[id] error:', err)
    return NextResponse.json({ error: 'Failed to update workspace' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check for agents still in this workspace
    const agentCount = await prisma.agent.count({ where: { workspaceId: id } })
    if (agentCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete workspace with ${agentCount} agent(s). Move or remove them first.` },
        { status: 400 }
      )
    }

    await prisma.agentWorkspace.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /workspaces/[id] error:', err)
    return NextResponse.json({ error: 'Failed to delete workspace' }, { status: 500 })
  }
}

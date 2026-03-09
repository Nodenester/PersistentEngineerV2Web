import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const workspaces = await prisma.agentWorkspace.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { agents: true, gitAccounts: true } },
      },
    })
    return NextResponse.json(workspaces)
  } catch (err) {
    console.error('[API] GET /workspaces error:', err)
    return NextResponse.json(
      { error: 'Failed to list workspaces' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, icon, color } = body

    if (!name?.trim()) {
      return NextResponse.json(
        { error: 'name is required' },
        { status: 400 }
      )
    }

    const workspace = await prisma.agentWorkspace.create({
      data: {
        name: name.trim(),
        description: description || null,
        icon: icon || null,
        color: color || '#3B82F6',
      },
    })

    return NextResponse.json(workspace, { status: 201 })
  } catch (err) {
    console.error('[API] POST /workspaces error:', err)
    return NextResponse.json(
      { error: 'Failed to create workspace' },
      { status: 500 }
    )
  }
}

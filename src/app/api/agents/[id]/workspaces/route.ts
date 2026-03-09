import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const workspaces = await prisma.agentRepo.findMany({
      where: { agentId: id },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(workspaces)
  } catch (err) {
    console.error('[API] GET /agents/[id]/workspaces error:', err)
    return NextResponse.json(
      { error: 'Failed to list workspaces' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, repoUrl, branch, claudeMd } = body

    if (!name) {
      return NextResponse.json(
        { error: 'name is required' },
        { status: 400 }
      )
    }

    const workspace = await prisma.agentRepo.create({
      data: {
        agentId: id,
        name,
        repoUrl: repoUrl || null,
        branch: branch || 'main',
        claudeMd: claudeMd || null,
      },
    })

    return NextResponse.json(workspace, { status: 201 })
  } catch (err) {
    console.error('[API] POST /agents/[id]/workspaces error:', err)
    return NextResponse.json(
      { error: 'Failed to create workspace' },
      { status: 500 }
    )
  }
}

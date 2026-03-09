import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; wid: string }> }
) {
  try {
    const { id, wid } = await params
    const body = await request.json()
    const { name, repoUrl, branch, claudeMd, envVars } = body

    const workspace = await prisma.agentRepo.update({
      where: { id: wid, agentId: id },
      data: {
        ...(name !== undefined && { name }),
        ...(repoUrl !== undefined && { repoUrl }),
        ...(branch !== undefined && { branch }),
        ...(claudeMd !== undefined && { claudeMd }),
        ...(envVars !== undefined && { envVars }),
      },
    })

    return NextResponse.json(workspace)
  } catch (err) {
    console.error('[API] PUT /agents/[id]/workspaces/[wid] error:', err)
    return NextResponse.json(
      { error: 'Failed to update workspace' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; wid: string }> }
) {
  try {
    const { id, wid } = await params

    await prisma.agentRepo.delete({
      where: { id: wid, agentId: id },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /agents/[id]/workspaces/[wid] error:', err)
    return NextResponse.json(
      { error: 'Failed to delete workspace' },
      { status: 500 }
    )
  }
}

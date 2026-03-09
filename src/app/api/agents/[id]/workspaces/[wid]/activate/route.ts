import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; wid: string }> }
) {
  try {
    const { id, wid } = await params

    // Deactivate all workspaces for this agent, then activate the target
    await prisma.$transaction([
      prisma.agentRepo.updateMany({
        where: { agentId: id },
        data: { isActive: false },
      }),
      prisma.agentRepo.update({
        where: { id: wid, agentId: id },
        data: { isActive: true },
      }),
    ])

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error(
      '[API] POST /agents/[id]/workspaces/[wid]/activate error:',
      err
    )
    return NextResponse.json(
      { error: 'Failed to activate workspace' },
      { status: 500 }
    )
  }
}

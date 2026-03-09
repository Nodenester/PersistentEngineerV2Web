import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const workspaceId = searchParams.get('workspaceId')

    const where = workspaceId ? { workspaceId } : {}

    const accounts = await prisma.gitAccount.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        provider: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        scopes: true,
        expiresAt: true,
        workspaceId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return NextResponse.json(accounts)
  } catch (err) {
    console.error('[API] GET /git-accounts error:', err)
    return NextResponse.json(
      { error: 'Failed to list git accounts' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    await prisma.gitAccount.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /git-accounts error:', err)
    return NextResponse.json(
      { error: 'Failed to delete git account' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const server = await prisma.remoteServer.findUnique({
      where: { id },
      include: { agents: { select: { id: true, name: true, state: true } } },
    })

    if (!server) {
      return NextResponse.json(
        { error: 'Remote server not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(server)
  } catch (err) {
    console.error('[API] GET /remote-servers/[id] error:', err)
    return NextResponse.json(
      { error: 'Failed to get remote server' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await prisma.remoteServer.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Remote server not found' },
        { status: 404 }
      )
    }

    const { name, host, port, username, sshKey } = body
    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (host !== undefined) updateData.host = host
    if (port !== undefined) updateData.port = port
    if (username !== undefined) updateData.username = username
    if (sshKey !== undefined) updateData.sshKey = sshKey

    const server = await prisma.remoteServer.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(server)
  } catch (err) {
    console.error('[API] PUT /remote-servers/[id] error:', err)
    return NextResponse.json(
      { error: 'Failed to update remote server' },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const existing = await prisma.remoteServer.findUnique({
      where: { id },
      include: { agents: { select: { id: true } } },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Remote server not found' },
        { status: 404 }
      )
    }

    if (existing.agents.length > 0) {
      return NextResponse.json(
        {
          error: 'Cannot delete server with active agents. Remove agents first.',
        },
        { status: 400 }
      )
    }

    await prisma.remoteServer.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /remote-servers/[id] error:', err)
    return NextResponse.json(
      { error: 'Failed to delete remote server' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const servers = await prisma.remoteServer.findMany({
      orderBy: { createdAt: 'desc' },
      include: { agents: { select: { id: true, name: true, state: true } } },
    })
    return NextResponse.json(servers)
  } catch (err) {
    console.error('[API] GET /remote-servers error:', err)
    return NextResponse.json(
      { error: 'Failed to list remote servers' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, host, port, username, sshKey } = body

    if (!name || !host || !username || !sshKey) {
      return NextResponse.json(
        { error: 'name, host, username, and sshKey are required' },
        { status: 400 }
      )
    }

    const server = await prisma.remoteServer.create({
      data: {
        name,
        host,
        port: port || 22,
        username,
        sshKey,
      },
    })

    return NextResponse.json(server, { status: 201 })
  } catch (err) {
    console.error('[API] POST /remote-servers error:', err)
    return NextResponse.json(
      { error: 'Failed to create remote server' },
      { status: 500 }
    )
  }
}

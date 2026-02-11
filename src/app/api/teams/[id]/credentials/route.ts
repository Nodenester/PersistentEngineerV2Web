import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  listCredentialKeys,
  setCredential,
  getCredential,
  deleteCredential,
} from '@/lib/credentials/credential-service'

type RouteParams = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const team = await prisma.team.findUnique({ where: { id } })
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    const keys = await listCredentialKeys(id)
    return NextResponse.json({ keys })
  } catch (err) {
    console.error('[API] GET /teams/[id]/credentials error:', err)
    return NextResponse.json({ error: 'Failed to list credentials' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { key, value, reveal } = body

    const team = await prisma.team.findUnique({ where: { id } })
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // If reveal is true, return decrypted value for a specific key
    if (reveal && key) {
      const decrypted = await getCredential(id, key)
      if (decrypted === null) {
        return NextResponse.json({ error: 'Credential not found' }, { status: 404 })
      }
      return NextResponse.json({ key, value: decrypted })
    }

    if (!key || !value) {
      return NextResponse.json(
        { error: 'key and value are required' },
        { status: 400 }
      )
    }

    await setCredential(id, key, value)
    return NextResponse.json({ success: true, key }, { status: 201 })
  } catch (err) {
    console.error('[API] POST /teams/[id]/credentials error:', err)
    return NextResponse.json({ error: 'Failed to set credential' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { key } = body

    if (!key) {
      return NextResponse.json({ error: 'key is required' }, { status: 400 })
    }

    const team = await prisma.team.findUnique({ where: { id } })
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    await deleteCredential(id, key)
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API] DELETE /teams/[id]/credentials error:', err)
    return NextResponse.json({ error: 'Failed to delete credential' }, { status: 500 })
  }
}

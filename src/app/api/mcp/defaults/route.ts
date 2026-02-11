import { NextResponse } from 'next/server'
import { getDefaultServers, getMcpRegistry } from '@/lib/mcp-registry'

// In-memory store for global defaults override.
// In production this would be backed by a DB table (McpDefault).
let globalDefaultOverride: string[] | null = null

export async function GET() {
  const defaults = globalDefaultOverride
    ? getMcpRegistry().filter((s) => globalDefaultOverride!.includes(s.name))
    : getDefaultServers()

  return NextResponse.json({
    servers: defaults.map((s) => s.name),
    entries: defaults,
  })
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { servers } = body

    if (!Array.isArray(servers)) {
      return NextResponse.json(
        { error: 'servers must be an array of server names' },
        { status: 400 }
      )
    }

    // Validate all server names exist in registry
    const registry = getMcpRegistry()
    const invalid = servers.filter(
      (name: string) => !registry.find((s) => s.name === name)
    )

    if (invalid.length > 0) {
      return NextResponse.json(
        { error: `Unknown servers: ${invalid.join(', ')}` },
        { status: 400 }
      )
    }

    globalDefaultOverride = servers

    const defaults = registry.filter((s) => servers.includes(s.name))

    return NextResponse.json({
      servers: defaults.map((s) => s.name),
      entries: defaults,
    })
  } catch (err) {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}

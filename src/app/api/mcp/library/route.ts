import { NextResponse } from 'next/server'
import {
  getMcpRegistry,
  searchMcpServers,
  getMcpServersByCategory,
  type McpServerEntry,
} from '@/lib/mcp-registry'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')
  const category = searchParams.get('category') as McpServerEntry['category'] | null

  let servers: McpServerEntry[]

  if (query) {
    servers = searchMcpServers(query)
  } else if (category) {
    servers = getMcpServersByCategory(category)
  } else {
    servers = getMcpRegistry()
  }

  return NextResponse.json({
    servers,
    total: getMcpRegistry().length,
    filtered: servers.length,
  })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, displayName, description, category, command, args, env, tags } = body

    if (!name || !command) {
      return NextResponse.json(
        { error: 'name and command are required' },
        { status: 400 }
      )
    }

    // Build a custom server entry
    const customServer: McpServerEntry = {
      name,
      displayName: displayName || name,
      description: description || `Custom MCP server: ${name}`,
      category: category || 'custom',
      defaultConfig: {
        command,
        args: args || [],
        ...(env ? { env } : {}),
      },
      configSchema: {
        type: 'object',
        properties: {
          command: { type: 'string' },
          args: { type: 'array', items: { type: 'string' } },
        },
      },
      tools: [],
      isDefault: false,
      isBuiltIn: false,
      tags: tags || [],
    }

    // In a full implementation, this would save to McpLibraryEntry in DB.
    // For now, return the constructed entry so the client can use it.
    return NextResponse.json(customServer, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    )
  }
}

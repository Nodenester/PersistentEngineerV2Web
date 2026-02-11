import { NextResponse } from 'next/server'
import { getMcpRegistry } from '@/lib/mcp-registry'

export async function GET() {
  return NextResponse.json(getMcpRegistry())
}

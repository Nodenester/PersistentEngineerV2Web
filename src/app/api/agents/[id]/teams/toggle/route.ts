import { NextRequest, NextResponse } from 'next/server';
import { publishCommand } from '@/lib/redis';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const enabled = body.enabled !== false; // default true

  try {
    await publishCommand(id, {
      type: 'enable_agent_teams',
      parameters: { enabled },
    });

    return NextResponse.json({
      status: 'command_sent',
      enabled,
      message: `Agent teams ${enabled ? 'enabled' : 'disabled'}. Listen on WebSocket for agent_teams_toggled event.`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to toggle agent teams' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { publishCommand } from '@/lib/redis';

// GET - List active teams for an agent
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    // Send get_teams command to agent via Redis
    await publishCommand(id, { type: 'get_teams', parameters: {} });

    // Wait briefly for response event (or return pending)
    return NextResponse.json({
      status: 'command_sent',
      message: 'Teams list requested. Listen on WebSocket for teams_list event.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to request teams list' },
      { status: 500 }
    );
  }
}

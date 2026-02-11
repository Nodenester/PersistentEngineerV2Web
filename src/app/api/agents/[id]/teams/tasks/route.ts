import { NextRequest, NextResponse } from 'next/server';
import { publishCommand } from '@/lib/redis';

// GET - Get tasks for a specific team
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const teamName = request.nextUrl.searchParams.get('team');

  if (!teamName) {
    return NextResponse.json(
      { error: 'team query parameter required' },
      { status: 400 }
    );
  }

  try {
    await publishCommand(id, {
      type: 'get_team_tasks',
      parameters: { team_name: teamName },
    });

    return NextResponse.json({
      status: 'command_sent',
      message: 'Team tasks requested. Listen on WebSocket for team_tasks event.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to request team tasks' },
      { status: 500 }
    );
  }
}

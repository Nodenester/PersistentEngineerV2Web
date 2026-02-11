'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAgentEvents } from '@/hooks/use-agent-events';

interface TeamMember {
  name: string;
  agentId: string;
  agentType: string;
}

interface Team {
  name: string;
  config: Record<string, any>;
  members: TeamMember[];
}

interface TeamTask {
  id: string;
  subject: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  owner?: string;
  blockedBy?: string[];
}

interface AgentTeamsViewProps {
  agentId: string;
}

export function AgentTeamsView({ agentId }: AgentTeamsViewProps) {
  const [teamsEnabled, setTeamsEnabled] = useState(true);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [teamTasks, setTeamTasks] = useState<TeamTask[]>([]);
  const [loading, setLoading] = useState(false);
  const { events, isConnected } = useAgentEvents(agentId);

  // Listen for team-related events
  useEffect(() => {
    const latestEvent = events[events.length - 1];
    if (!latestEvent) return;

    if (latestEvent.type === 'teams_list') {
      setTeams(latestEvent.data?.teams || []);
      setLoading(false);
    } else if (latestEvent.type === 'team_tasks') {
      setTeamTasks(latestEvent.data?.tasks || []);
    } else if (latestEvent.type === 'agent_teams_toggled') {
      setTeamsEnabled(latestEvent.data?.enabled ?? true);
    }
  }, [events]);

  const refreshTeams = useCallback(async () => {
    setLoading(true);
    try {
      await fetch(`/api/agents/${agentId}/teams`);
    } catch (err) {
      setLoading(false);
    }
  }, [agentId]);

  const loadTeamTasks = useCallback(async (teamName: string) => {
    setSelectedTeam(teamName);
    try {
      await fetch(`/api/agents/${agentId}/teams/tasks?team=${teamName}`);
    } catch (err) {
      console.error('Failed to load team tasks:', err);
    }
  }, [agentId]);

  const toggleTeams = useCallback(async (enabled: boolean) => {
    try {
      await fetch(`/api/agents/${agentId}/teams/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
    } catch (err) {
      console.error('Failed to toggle agent teams:', err);
    }
  }, [agentId]);

  useEffect(() => {
    refreshTeams();
  }, [refreshTeams]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'in_progress': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'pending': return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
      default: return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
    }
  };

  const getMemberRoleBadge = (agentType: string) => {
    if (agentType === 'team-lead') return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  };

  return (
    <div className="space-y-6">
      {/* Header with toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-zinc-50">Agent Teams</h3>
          <p className="text-sm text-zinc-400">
            Coordinate multiple Claude Code instances working together
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-400">
            {teamsEnabled ? 'Enabled' : 'Disabled'}
          </span>
          <Switch
            checked={teamsEnabled}
            onCheckedChange={toggleTeams}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={refreshTeams}
            disabled={loading}
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {!teamsEnabled && (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="pt-6">
            <p className="text-zinc-400 text-sm">
              Agent Teams is disabled. Enable it to allow this agent to coordinate
              multiple Claude Code instances for complex parallel tasks.
            </p>
          </CardContent>
        </Card>
      )}

      {teamsEnabled && (
        <>
          {/* Active Teams */}
          {teams.length === 0 && !loading ? (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="pt-6 text-center">
                <p className="text-zinc-400 text-sm">
                  No active teams. Teams are created automatically when the agent
                  receives tasks that benefit from parallel work.
                </p>
                <p className="text-zinc-500 text-xs mt-2">
                  Try sending a task like: &quot;Create an agent team to review this codebase
                  from multiple angles&quot;
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {loading && (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full bg-zinc-800" />
                  <Skeleton className="h-32 w-full bg-zinc-800" />
                </div>
              )}
              {teams.map((team) => (
                <Card
                  key={team.name}
                  className={`bg-zinc-900 border-zinc-800 cursor-pointer transition-colors ${
                    selectedTeam === team.name ? 'border-blue-500/50' : 'hover:border-zinc-700'
                  }`}
                  onClick={() => loadTeamTasks(team.name)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-zinc-50 text-base">
                        {team.name}
                      </CardTitle>
                      <Badge variant="outline" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                        Active
                      </Badge>
                    </div>
                    <CardDescription className="text-zinc-400">
                      {team.members.length} member{team.members.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {team.members.map((member) => (
                        <TooltipProvider key={member.agentId}>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge
                                variant="outline"
                                className={getMemberRoleBadge(member.agentType)}
                              >
                                {member.name}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent className="bg-zinc-800 border-zinc-700">
                              <p className="text-xs">Type: {member.agentType}</p>
                              <p className="text-xs text-zinc-400">ID: {member.agentId}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Team Tasks */}
          {selectedTeam && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-zinc-50 text-base">
                  Tasks - {selectedTeam}
                </CardTitle>
                <CardDescription className="text-zinc-400">
                  Shared task list for the team
                </CardDescription>
              </CardHeader>
              <CardContent>
                {teamTasks.length === 0 ? (
                  <p className="text-zinc-500 text-sm">No tasks found for this team.</p>
                ) : (
                  <ScrollArea className="max-h-96">
                    <div className="space-y-2">
                      {teamTasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-start gap-3 p-3 rounded-lg bg-zinc-950 border border-zinc-800"
                        >
                          <Badge
                            variant="outline"
                            className={`text-xs shrink-0 mt-0.5 ${getStatusColor(task.status)}`}
                          >
                            {task.status.replace('_', ' ')}
                          </Badge>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-zinc-200 font-medium">
                              {task.subject}
                            </p>
                            {task.description && (
                              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-1.5">
                              {task.owner && (
                                <span className="text-xs text-zinc-500">
                                  Owner: <span className="text-zinc-400">{task.owner}</span>
                                </span>
                              )}
                              {task.blockedBy && task.blockedBy.length > 0 && (
                                <span className="text-xs text-amber-500">
                                  Blocked by: {task.blockedBy.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}

          {/* Info card */}
          <Card className="bg-zinc-900/50 border-zinc-800/50">
            <CardContent className="pt-6">
              <h4 className="text-sm font-medium text-zinc-300 mb-2">How Agent Teams Work</h4>
              <ul className="text-xs text-zinc-500 space-y-1.5">
                <li>&#8226; One Claude Code session acts as team lead, coordinating work</li>
                <li>&#8226; Teammates work independently, each in their own context window</li>
                <li>&#8226; Teammates communicate via direct messaging and shared task lists</li>
                <li>&#8226; Best for: parallel research/review, multi-module features, competing hypotheses</li>
                <li>&#8226; Start by sending a task that describes the team structure you want</li>
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

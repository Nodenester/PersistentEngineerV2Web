"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  MessageSquare,
  Settings,
  KeyRound,
  Plus,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TeamAgent {
  id: string;
  name: string;
  state: string;
}

interface Team {
  id: string;
  name: string;
  description: string | null;
  color: string;
  agents: TeamAgent[];
  agentCount: number;
  onlineCount: number;
  createdAt: string;
}

const STATE_DOT: Record<string, string> = {
  IDLE: "bg-emerald-500",
  WORKING: "bg-blue-500",
  ERROR: "bg-red-500",
  OFFLINE: "bg-zinc-600",
  STARTING: "bg-amber-500",
  STOPPING: "bg-amber-500",
};

interface TeamListProps {
  onCreateTeam: () => void;
  onManageTeam: (team: Team) => void;
  onSendMessage: (team: Team) => void;
  onCredentials: (team: Team) => void;
}

export function TeamList({
  onCreateTeam,
  onManageTeam,
  onSendMessage,
  onCredentials,
}: TeamListProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTeams = useCallback(async () => {
    try {
      const res = await fetch("/api/teams");
      if (!res.ok) return;
      const data = await res.json();
      setTeams(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
        Loading teams...
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <Users className="size-10 text-zinc-700" />
        <div className="text-center">
          <p className="text-sm text-zinc-400">No teams yet</p>
          <p className="text-xs text-zinc-600 mt-1">
            Create a team to organize agents and share credentials
          </p>
        </div>
        <Button onClick={onCreateTeam} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="size-3.5 mr-1.5" />
          Create Team
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {teams.map((team) => (
        <Card
          key={team.id}
          className="border-zinc-800 bg-zinc-900 hover:border-zinc-700 transition-colors"
        >
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <span
                className="size-3 rounded-full shrink-0"
                style={{ backgroundColor: team.color }}
              />
              <CardTitle className="text-sm text-zinc-50 truncate">
                {team.name}
              </CardTitle>
            </div>
            {team.description && (
              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                {team.description}
              </p>
            )}
          </CardHeader>

          <CardContent className="pb-2">
            <div className="flex items-center gap-2 mb-3">
              <Badge
                variant="outline"
                className="text-[10px] border-zinc-700 text-zinc-400"
              >
                {team.agentCount} agent{team.agentCount !== 1 ? "s" : ""}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  team.onlineCount > 0
                    ? "border-emerald-500/30 text-emerald-400"
                    : "border-zinc-700 text-zinc-500"
                )}
              >
                {team.onlineCount} online
              </Badge>
            </div>

            {/* Agent dots */}
            <div className="flex flex-wrap gap-1.5">
              {team.agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5"
                  title={`${agent.name} (${agent.state.toLowerCase()})`}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      STATE_DOT[agent.state] || "bg-zinc-600"
                    )}
                  />
                  <span className="text-[10px] text-zinc-400 truncate max-w-16">
                    {agent.name}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>

          <CardFooter className="gap-1.5 pt-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 text-xs"
              onClick={() => onManageTeam(team)}
            >
              <Settings className="size-3" />
              Manage
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 text-xs"
              onClick={() => onSendMessage(team)}
            >
              <MessageSquare className="size-3" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 text-xs"
              onClick={() => onCredentials(team)}
            >
              <KeyRound className="size-3" />
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

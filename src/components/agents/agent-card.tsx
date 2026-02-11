"use client";

import Link from "next/link";
import {
  MessageSquare,
  Monitor,
  RotateCcw,
  Trash2,
  MoreVertical,
  Terminal,
  AlertTriangle,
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
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAgents, type Agent } from "@/store/agents";
import { cn, formatRelativeTime } from "@/lib/utils";

const STATE_STYLES: Record<
  Agent["state"],
  { bg: string; text: string; label: string; dot: string }
> = {
  IDLE: { bg: "bg-emerald-500/20", text: "text-emerald-400", label: "Idle", dot: "bg-emerald-500" },
  WORKING: { bg: "bg-blue-500/20", text: "text-blue-400", label: "Working", dot: "bg-blue-500" },
  ERROR: { bg: "bg-red-500/20", text: "text-red-400", label: "Error", dot: "bg-red-500" },
  OFFLINE: { bg: "bg-zinc-500/20", text: "text-zinc-400", label: "Offline", dot: "bg-zinc-600" },
  STARTING: { bg: "bg-amber-500/20", text: "text-amber-400", label: "Starting", dot: "bg-amber-500" },
  STOPPING: { bg: "bg-amber-500/20", text: "text-amber-400", label: "Stopping", dot: "bg-amber-500" },
};

const MODE_STYLES: Record<Agent["mode"], { bg: string; text: string }> = {
  CONTAINER: { bg: "bg-purple-500/20", text: "text-purple-400" },
  LOCAL: { bg: "bg-cyan-500/20", text: "text-cyan-400" },
  REMOTE: { bg: "bg-orange-500/20", text: "text-orange-400" },
};

interface AgentCardProps {
  agent: Agent;
  credentialWarning?: boolean;
}

export function AgentCard({ agent, credentialWarning }: AgentCardProps) {
  const { toggleSelect, selectedAgentIds, removeAgent } = useAgents();
  const isSelected = selectedAgentIds.has(agent.id);
  const hasSelection = selectedAgentIds.size > 0;
  const stateStyle = STATE_STYLES[agent.state];
  const modeStyle = MODE_STYLES[agent.mode];

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/agents/${agent.id}`, { method: "DELETE" });
      if (res.ok) removeAgent(agent.id);
    } catch {
      // ignore
    }
  };

  const handleRestart = async () => {
    try {
      await fetch(`/api/agents/${agent.id}/restart`, { method: "POST" });
    } catch {
      // ignore
    }
  };

  return (
    <Card
      className={cn(
        "group relative border-zinc-800 bg-zinc-900 transition-all hover:border-zinc-700",
        isSelected && "border-blue-500/50 ring-1 ring-blue-500/20",
        credentialWarning && "border-yellow-500/40"
      )}
    >
      {/* Selection checkbox — only visible on hover or when something is selected */}
      <button
        onClick={(e) => { e.preventDefault(); toggleSelect(agent.id); }}
        className={cn(
          "absolute top-3 left-3 z-10 flex size-5 items-center justify-center rounded border transition-all",
          isSelected
            ? "border-blue-500 bg-blue-600 opacity-100"
            : hasSelection
              ? "border-zinc-600 bg-zinc-800 opacity-100"
              : "border-zinc-700 bg-zinc-800 opacity-0 group-hover:opacity-100"
        )}
      >
        {isSelected && (
          <svg className="size-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <CardHeader className="pb-2 pl-10">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <CardTitle className="truncate text-sm text-zinc-50">
              {agent.name}
            </CardTitle>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge
                className={cn(
                  "text-[10px] px-1.5 py-0",
                  modeStyle.bg,
                  modeStyle.text
                )}
              >
                {agent.mode.charAt(0) + agent.mode.slice(1).toLowerCase()}
              </Badge>
              <div className="flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full", stateStyle.dot, agent.state === "WORKING" && "animate-pulse")} />
                <span className={cn("text-[11px]", stateStyle.text)}>{stateStyle.label}</span>
              </div>
              {agent.activeTeams && agent.activeTeams > 0 && (
                <Badge
                  className={cn(
                    "text-[10px] px-1.5 py-0",
                    "bg-purple-500/20",
                    "text-purple-400",
                    "border-purple-500/30"
                  )}
                  variant="outline"
                >
                  {agent.activeTeams} team{agent.activeTeams !== 1 ? "s" : ""}
                </Badge>
              )}
              {credentialWarning && (
                <Badge
                  className={cn(
                    "text-[10px] px-1.5 py-0 gap-1",
                    "bg-yellow-500/20",
                    "text-yellow-400",
                    "border-yellow-500/30"
                  )}
                  variant="outline"
                >
                  <AlertTriangle className="size-2.5" />
                  Auth
                </Badge>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-zinc-500 hover:text-zinc-300"
              >
                <MoreVertical className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
              <DropdownMenuItem onClick={handleRestart} className="text-zinc-300">
                <RotateCcw className="size-3.5" />
                Restart
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                onClick={handleDelete}
                variant="destructive"
              >
                <Trash2 className="size-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-2">
        {agent.mode === "CONTAINER" && (
          <div className="mb-2 flex aspect-video max-h-24 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 overflow-hidden">
            {agent.vncUrl ? (
              <iframe
                src={agent.vncUrl}
                className="h-full w-full pointer-events-none"
                title="VNC Preview"
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-zinc-600">
                <Terminal className="size-4" />
                <span className="text-[10px]">Desktop not available</span>
              </div>
            )}
          </div>
        )}
        <div className="text-xs text-zinc-600">
          Created {formatRelativeTime(agent.createdAt)}
        </div>
      </CardContent>

      <CardFooter className="gap-2 pt-0">
        <Link href={`/agents/${agent.id}`} className="flex-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            <MessageSquare className="size-3.5" />
            Chat
          </Button>
        </Link>
        {agent.vncUrl && (
          <Button
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            onClick={() => window.open(agent.vncUrl, "_blank")}
          >
            <Monitor className="size-3.5" />
            Desktop
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

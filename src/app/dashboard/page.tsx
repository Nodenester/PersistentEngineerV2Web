"use client";

import { useEffect, useState } from "react";
import { Plus, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents, type Agent } from "@/store/agents";
import { useWorkspaceStore } from "@/store/workspace";
import { useAgentEvents } from "@/hooks/use-agent-events";
import { AgentCard } from "@/components/agents/agent-card";
import { CreateAgentDialog } from "@/components/agents/create-agent-dialog";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { ActivityTimeline } from "@/components/dashboard/activity-timeline";

export default function DashboardPage() {
  const { agents, isLoading, error, fetchAgents } = useAgents();
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Filter agents by active workspace
  const filteredAgents = activeWorkspaceId
    ? agents.filter((a: Agent) => a.workspaceId === activeWorkspaceId)
    : agents;

  // Subscribe to global agent events for real-time state updates
  useAgentEvents("");

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage your persistent agents
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="size-4" />
          Create Agent
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="mb-6">
        <StatsCards />
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Main content: Agent grid + Activity timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        {/* Agent Grid */}
        <div>
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-6">
                  <Skeleton className="h-5 w-32 bg-zinc-800" />
                  <Skeleton className="h-4 w-20 bg-zinc-800" />
                  <Skeleton className="h-8 w-full bg-zinc-800" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-16 bg-zinc-800" />
                    <Skeleton className="h-8 w-16 bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 py-20">
              <Bot className="mb-4 size-12 text-zinc-700" />
              <h3 className="text-lg font-medium text-zinc-400">No agents yet</h3>
              <p className="mt-1 text-sm text-zinc-600">
                Create your first agent to get started.
              </p>
              <Button
                onClick={() => setDialogOpen(true)}
                className="mt-4 bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="size-4" />
                Create Agent
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredAgents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          )}
        </div>

        {/* Activity Timeline */}
        <div className="hidden lg:block">
          <ActivityTimeline />
        </div>
      </div>

      {/* Activity timeline for smaller screens */}
      <div className="mt-6 lg:hidden">
        <ActivityTimeline />
      </div>

      <CreateAgentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Cpu,
  HardDrive,
  Wifi,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DashboardStats {
  totalAgents: number;
  activeAgents: number;
  idleAgents: number;
  errorAgents: number;
  offlineAgents: number;
  startingAgents: number;
  tasksToday: number;
  messagesTotal: number;
  cronJobsActive: number;
  triggersActive: number;
}

interface AgentInfo {
  id: string;
  name: string;
  mode: string;
  state: string;
}

interface ContainerStats {
  cpuPercent: number;
  memoryUsageMb: number;
  memoryLimitMb: number;
  networkRxMb: number;
  networkTxMb: number;
}

const STATE_COLORS: Record<string, string> = {
  IDLE: "bg-emerald-500",
  WORKING: "bg-blue-500",
  ERROR: "bg-red-500",
  OFFLINE: "bg-zinc-600",
  STARTING: "bg-amber-500",
  STOPPING: "bg-amber-500",
};

const STATE_LABELS: Record<string, string> = {
  IDLE: "Idle",
  WORKING: "Working",
  ERROR: "Error",
  OFFLINE: "Offline",
  STARTING: "Starting",
  STOPPING: "Stopping",
};

export default function MonitoringPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [containerStats, setContainerStats] = useState<
    Record<string, ContainerStats>
  >({});

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, agentsRes] = await Promise.all([
        fetch("/api/dashboard/stats"),
        fetch("/api/agents"),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (agentsRes.ok) setAgents(await agentsRes.json());
    } catch {
      // silently fail
    }
  }, []);

  const fetchContainerStats = useCallback(async () => {
    const containerAgents = agents.filter((a) => a.mode === "CONTAINER");
    const results: Record<string, ContainerStats> = {};
    await Promise.all(
      containerAgents.map(async (agent) => {
        try {
          const res = await fetch(`/api/agents/${agent.id}/stats`);
          if (res.ok) {
            results[agent.id] = await res.json();
          }
        } catch {
          // skip
        }
      })
    );
    setContainerStats(results);
  }, [agents]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10_000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    if (agents.length > 0) {
      fetchContainerStats();
      const interval = setInterval(fetchContainerStats, 15_000);
      return () => clearInterval(interval);
    }
  }, [agents, fetchContainerStats]);

  const healthyCount = stats
    ? stats.totalAgents - stats.errorAgents - stats.offlineAgents
    : 0;
  const healthPercent =
    stats && stats.totalAgents > 0
      ? Math.round((healthyCount / stats.totalAgents) * 100)
      : 100;

  const errorAgents = agents.filter((a) => a.state === "ERROR");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-50">Monitoring</h1>
        <p className="mt-1 text-sm text-zinc-400">
          System health and resource usage
        </p>
      </div>

      {/* System Health Bar */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardContent className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="size-5 text-zinc-400" />
              <div>
                <span className="text-sm font-medium text-zinc-200">
                  System Health
                </span>
                <span className="ml-2 text-xs text-zinc-500">
                  {healthyCount} / {stats?.totalAgents ?? 0} agents healthy
                </span>
              </div>
            </div>
            <span
              className={cn(
                "text-lg font-bold",
                healthPercent >= 80
                  ? "text-emerald-400"
                  : healthPercent >= 50
                    ? "text-amber-400"
                    : "text-red-400"
              )}
            >
              {healthPercent}%
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                healthPercent >= 80
                  ? "bg-emerald-500"
                  : healthPercent >= 50
                    ? "bg-amber-500"
                    : "bg-red-500"
              )}
              style={{ width: `${healthPercent}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Agent Status Grid */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-zinc-200">Agent Status</CardTitle>
        </CardHeader>
        <CardContent>
          {agents.length === 0 ? (
            <p className="text-xs text-zinc-600">No agents registered</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {agents.map((agent) => (
                <Link key={agent.id} href={`/agents/${agent.id}`}>
                  <div className="group flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 transition-colors hover:border-zinc-700">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        STATE_COLORS[agent.state] ?? "bg-zinc-600",
                        agent.state === "WORKING" && "animate-pulse"
                      )}
                    />
                    <span className="text-xs text-zinc-300 group-hover:text-zinc-100">
                      {agent.name}
                    </span>
                    <span className="text-[10px] text-zinc-600">
                      {STATE_LABELS[agent.state] ?? agent.state}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="px-4 py-3">
            <div className="text-xs text-zinc-500">Tasks Today</div>
            <div className="mt-1 text-2xl font-bold text-zinc-50">
              {stats?.tasksToday ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="px-4 py-3">
            <div className="text-xs text-zinc-500">Total Messages</div>
            <div className="mt-1 text-2xl font-bold text-zinc-50">
              {stats?.messagesTotal ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="px-4 py-3">
            <div className="text-xs text-zinc-500">Active Automations</div>
            <div className="mt-1 text-2xl font-bold text-zinc-50">
              {(stats?.cronJobsActive ?? 0) + (stats?.triggersActive ?? 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm text-zinc-200">
            <AlertTriangle className="size-4 text-amber-400" />
            Active Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {errorAgents.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <CheckCircle2 className="size-3.5 text-emerald-500" />
              No active alerts
            </div>
          ) : (
            <div className="space-y-2">
              {errorAgents.map((agent) => (
                <Link key={agent.id} href={`/agents/${agent.id}`}>
                  <div className="flex items-center gap-3 rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2 transition-colors hover:bg-red-500/10">
                    <AlertTriangle className="size-3.5 shrink-0 text-red-400" />
                    <span className="text-xs text-red-300">
                      Agent &quot;{agent.name}&quot; is in ERROR state
                    </span>
                    <Badge className="ml-auto bg-red-500/20 text-[10px] text-red-400">
                      Error
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resource Usage */}
      {Object.keys(containerStats).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-zinc-200">
              Resource Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-2 pr-4 text-left font-medium">Agent</th>
                    <th className="px-4 py-2 text-left font-medium">
                      <div className="flex items-center gap-1">
                        <Cpu className="size-3" /> CPU
                      </div>
                    </th>
                    <th className="px-4 py-2 text-left font-medium">
                      <div className="flex items-center gap-1">
                        <HardDrive className="size-3" /> RAM
                      </div>
                    </th>
                    <th className="px-4 py-2 text-left font-medium">
                      <div className="flex items-center gap-1">
                        <Wifi className="size-3" /> Network
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {agents
                    .filter((a) => containerStats[a.id])
                    .map((agent) => {
                      const s = containerStats[agent.id];
                      return (
                        <tr
                          key={agent.id}
                          className="text-zinc-300 hover:bg-zinc-800/30"
                        >
                          <td className="py-2 pr-4 font-medium">
                            {agent.name}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={cn(
                                s.cpuPercent > 80
                                  ? "text-red-400"
                                  : s.cpuPercent > 50
                                    ? "text-amber-400"
                                    : "text-zinc-300"
                              )}
                            >
                              {s.cpuPercent.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-4 py-2">
                            {s.memoryUsageMb.toFixed(0)} MB
                            <span className="text-zinc-600">
                              {" "}
                              / {s.memoryLimitMb.toFixed(0)} MB
                            </span>
                          </td>
                          <td className="px-4 py-2">
                            <span className="text-emerald-400">
                              {s.networkRxMb.toFixed(1)}
                            </span>
                            <span className="text-zinc-600"> / </span>
                            <span className="text-blue-400">
                              {s.networkTxMb.toFixed(1)}
                            </span>
                            <span className="text-zinc-600"> MB</span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

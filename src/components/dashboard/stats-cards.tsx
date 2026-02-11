"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Bot,
  Play,
  Pause,
  AlertTriangle,
  ListChecks,
  Zap,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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

const STAT_CARDS = [
  {
    key: "totalAgents" as const,
    label: "Total Agents",
    icon: Bot,
    color: "text-zinc-400",
    bg: "bg-zinc-500/10",
    border: "border-zinc-700",
  },
  {
    key: "activeAgents" as const,
    label: "Active",
    icon: Play,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
  },
  {
    key: "idleAgents" as const,
    label: "Idle",
    icon: Pause,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  {
    key: "errorAgents" as const,
    label: "Error",
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
  },
  {
    key: "tasksToday" as const,
    label: "Tasks Today",
    icon: ListChecks,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  {
    key: "automations" as const,
    label: "Automations",
    icon: Zap,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
  },
] as const;

export function StatsCards() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/stats");
      if (res.ok) {
        setStats(await res.json());
      }
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10_000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const getValue = (key: (typeof STAT_CARDS)[number]["key"]): number => {
    if (!stats) return 0;
    if (key === "automations") return stats.cronJobsActive + stats.triggersActive;
    return stats[key];
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {STAT_CARDS.map((card) => (
        <Card
          key={card.key}
          className={cn(
            "border-zinc-800 bg-zinc-900 py-0",
            card.border
          )}
        >
          <CardContent className="flex items-center gap-3 px-4 py-3">
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg",
                card.bg
              )}
            >
              <card.icon className={cn("size-4", card.color)} />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-bold text-zinc-50">
                {stats ? getValue(card.key) : "-"}
              </div>
              <div className="truncate text-[11px] text-zinc-500">
                {card.label}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

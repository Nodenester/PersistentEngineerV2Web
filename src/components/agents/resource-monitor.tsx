"use client";

import { useEffect, useState, useCallback } from "react";
import { Cpu, MemoryStick } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { cn } from "@/lib/utils";

interface StatsPoint {
  time: string;
  cpu: number;
  memory: number;
}

interface ResourceMonitorProps {
  agentId: string;
}

export function ResourceMonitor({ agentId }: ResourceMonitorProps) {
  const [data, setData] = useState<StatsPoint[]>([]);
  const [current, setCurrent] = useState<{ cpu: number; memory: number } | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/stats`);
      if (!res.ok) return;
      const stats = await res.json();
      const point: StatsPoint = {
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        cpu: stats.cpu ?? 0,
        memory: stats.memory ?? 0,
      };
      setCurrent({ cpu: point.cpu, memory: point.memory });
      setData((prev) => {
        const next = [...prev, point];
        return next.length > 20 ? next.slice(-20) : next;
      });
    } catch {
      // ignore
    }
  }, [agentId]);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  return (
    <div className="space-y-4">
      {/* Current stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Cpu className="size-3.5" />
            CPU
          </div>
          <div className="mt-1 text-lg font-bold text-zinc-50">
            {current ? `${current.cpu.toFixed(1)}%` : "--"}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <MemoryStick className="size-3.5" />
            RAM
          </div>
          <div className="mt-1 text-lg font-bold text-zinc-50">
            {current ? `${current.memory.toFixed(1)}%` : "--"}
          </div>
        </div>
      </div>

      {/* CPU Chart */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
        <h4 className="mb-2 text-xs font-medium text-zinc-500">CPU Usage</h4>
        <div className="h-32">
          {data.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    background: "#18181b",
                    border: "1px solid #3f3f46",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cpu"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-zinc-600">
              Collecting data...
            </div>
          )}
        </div>
      </div>

      {/* Memory Chart */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
        <h4 className="mb-2 text-xs font-medium text-zinc-500">Memory Usage</h4>
        <div className="h-32">
          {data.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    background: "#18181b",
                    border: "1px solid #3f3f46",
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="memory"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-zinc-600">
              Collecting data...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

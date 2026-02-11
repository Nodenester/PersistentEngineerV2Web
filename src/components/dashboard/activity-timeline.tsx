"use client";

import { useEffect, useState, useCallback } from "react";
import {
  MessageSquare,
  Clock,
  Zap,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";

interface ActivityEvent {
  type: "task" | "cron" | "trigger" | "error";
  description: string;
  agentName?: string;
  status?: string;
  timestamp: string;
}

const EVENT_STYLES: Record<
  ActivityEvent["type"],
  { icon: typeof MessageSquare; color: string; bg: string }
> = {
  task: {
    icon: MessageSquare,
    color: "text-blue-400",
    bg: "bg-blue-500/20",
  },
  cron: {
    icon: Clock,
    color: "text-amber-400",
    bg: "bg-amber-500/20",
  },
  trigger: {
    icon: Zap,
    color: "text-purple-400",
    bg: "bg-purple-500/20",
  },
  error: {
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-500/20",
  },
};

export function ActivityTimeline() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivity = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/activity?limit=20");
      if (res.ok) {
        setEvents(await res.json());
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivity();
    const interval = setInterval(fetchActivity, 10_000);
    return () => clearInterval(interval);
  }, [fetchActivity]);

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900">
      <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
        <Activity className="size-4 text-zinc-400" />
        <h3 className="text-sm font-medium text-zinc-200">Recent Activity</h3>
      </div>
      <div className="max-h-[400px] overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-xs text-zinc-600">
            Loading activity...
          </div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-600">
            No recent activity
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/50">
            {events.map((event, i) => {
              const style = EVENT_STYLES[event.type];
              const Icon = style.icon;
              return (
                <div
                  key={i}
                  className="flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-zinc-800/30"
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
                      style.bg
                    )}
                  >
                    <Icon className={cn("size-3", style.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {event.description}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      {event.agentName && (
                        <span className="text-[10px] text-zinc-500">
                          {event.agentName}
                        </span>
                      )}
                      <span className="text-[10px] text-zinc-600">
                        {formatRelativeTime(event.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

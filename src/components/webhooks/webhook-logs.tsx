"use client";

import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelativeTime } from "@/lib/utils";

interface WebhookLog {
  id: string;
  webhookId: string;
  event: string;
  payload: Record<string, unknown>;
  status: string;
  renderedMessage: string | null;
  error: string | null;
  createdAt: string;
}

interface WebhookLogsProps {
  webhookId: string;
  webhookName: string;
  onBack: () => void;
}

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  success: { bg: "bg-emerald-500/10", text: "text-emerald-400" },
  failed: { bg: "bg-red-500/10", text: "text-red-400" },
  ignored: { bg: "bg-zinc-500/10", text: "text-zinc-400" },
};

export function WebhookLogs({ webhookId, webhookName, onBack }: WebhookLogsProps) {
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = useCallback(async (cursor?: string) => {
    try {
      const params = new URLSearchParams({ limit: "20" });
      if (cursor) params.set("cursor", cursor);
      const res = await fetch(`/api/webhooks/${webhookId}/logs?${params}`);
      if (!res.ok) return;
      const data = await res.json();
      if (cursor) {
        setLogs((prev) => [...prev, ...data.logs]);
      } else {
        setLogs(data.logs);
      }
      setNextCursor(data.nextCursor);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [webhookId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" onClick={onBack}>
          <ArrowLeft className="size-4" />
        </Button>
        <h3 className="text-sm font-medium text-zinc-100">
          Logs: {webhookName}
        </h3>
      </div>

      {loading && (
        <div className="py-8 text-center text-xs text-zinc-600">Loading...</div>
      )}

      {!loading && logs.length === 0 && (
        <div className="py-8 text-center text-xs text-zinc-600">
          No delivery logs yet
        </div>
      )}

      <div className="space-y-1">
        {logs.map((log) => {
          const style = STATUS_STYLES[log.status] ?? STATUS_STYLES.ignored;
          const isExpanded = expandedId === log.id;

          return (
            <div key={log.id} className="rounded-md border border-zinc-800 bg-zinc-900/30">
              <button
                onClick={() => setExpandedId(isExpanded ? null : log.id)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left"
              >
                <span className="text-zinc-500">
                  {isExpanded ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                </span>
                <Badge className={cn(style.bg, style.text, "text-[10px] px-1.5 py-0")}>
                  {log.status}
                </Badge>
                <span className="text-xs text-zinc-300">{log.event}</span>
                <span className="flex-1 truncate text-xs text-zinc-600">
                  {log.renderedMessage
                    ? log.renderedMessage.slice(0, 80)
                    : log.error ?? ""}
                </span>
                <span className="shrink-0 text-[10px] text-zinc-600">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </button>

              {isExpanded && (
                <div className="border-t border-zinc-800 px-3 py-2 space-y-2">
                  {log.renderedMessage && (
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase">
                        Rendered Message
                      </span>
                      <pre className="mt-0.5 whitespace-pre-wrap rounded bg-zinc-950 p-2 text-xs text-zinc-300 font-mono">
                        {log.renderedMessage}
                      </pre>
                    </div>
                  )}
                  {log.error && (
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase">Error</span>
                      <pre className="mt-0.5 whitespace-pre-wrap rounded bg-red-950/30 p-2 text-xs text-red-400 font-mono">
                        {log.error}
                      </pre>
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] text-zinc-500 uppercase">Payload</span>
                    <pre className="mt-0.5 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-zinc-950 p-2 text-[10px] text-zinc-500 font-mono">
                      {JSON.stringify(log.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {nextCursor && (
        <div className="mt-3 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fetchLogs(nextCursor)}
            className="text-xs text-zinc-400"
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}

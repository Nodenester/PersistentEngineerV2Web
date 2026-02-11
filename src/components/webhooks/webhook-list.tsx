"use client";

import { useState } from "react";
import {
  GitBranch,
  Trash2,
  Edit,
  Play,
  FileText,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelativeTime } from "@/lib/utils";

interface WebhookAgent {
  id: string;
  name: string;
}

interface Webhook {
  id: string;
  name: string;
  agentId: string;
  enabled: boolean;
  repoUrl: string;
  webhookSecret: string;
  events: string[];
  branchFilter: string;
  actionType: string;
  messageTemplate: string;
  triggerCount: number;
  lastTriggeredAt: string | null;
  createdAt: string;
  agent: WebhookAgent;
}

interface WebhookListProps {
  webhooks: Webhook[];
  onEdit: (webhook: Webhook) => void;
  onDelete: (id: string) => void;
  onTest: (id: string) => void;
  onViewLogs: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
}

export function WebhookList({
  webhooks,
  onEdit,
  onDelete,
  onTest,
  onViewLogs,
  onToggle,
}: WebhookListProps) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await onDelete(id);
    } finally {
      setDeleting(null);
    }
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    try {
      await onTest(id);
    } finally {
      setTesting(null);
    }
  };

  if (webhooks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <GitBranch className="mb-3 size-10 text-zinc-600" />
        <p className="text-sm text-zinc-500">No webhooks configured yet</p>
        <p className="mt-1 text-xs text-zinc-600">
          Create a webhook to trigger agents from GitHub events
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {webhooks.map((webhook) => (
        <div
          key={webhook.id}
          className={cn(
            "rounded-lg border border-zinc-800 bg-zinc-900/50 p-4",
            !webhook.enabled && "opacity-60"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-medium text-zinc-100">
                  {webhook.name}
                </h3>
                <button
                  onClick={() => onToggle(webhook.id, !webhook.enabled)}
                  className="shrink-0 text-zinc-500 hover:text-zinc-300 transition-colors"
                  title={webhook.enabled ? "Disable" : "Enable"}
                >
                  {webhook.enabled ? (
                    <ToggleRight className="size-4 text-emerald-500" />
                  ) : (
                    <ToggleLeft className="size-4" />
                  )}
                </button>
              </div>

              <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                <span className="truncate">{webhook.repoUrl}</span>
                <span className="text-zinc-700">|</span>
                <span>Agent: {webhook.agent.name}</span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {webhook.events.map((event) => (
                  <Badge
                    key={event}
                    className="bg-zinc-800 text-zinc-400 text-[10px] px-1.5 py-0"
                  >
                    {event}
                  </Badge>
                ))}
                {webhook.branchFilter && (
                  <Badge className="bg-blue-500/10 text-blue-400 text-[10px] px-1.5 py-0">
                    branch: {webhook.branchFilter}
                  </Badge>
                )}
              </div>

              <div className="mt-2 flex items-center gap-3 text-[11px] text-zinc-600">
                <span>Triggers: {webhook.triggerCount}</span>
                {webhook.lastTriggeredAt && (
                  <span>
                    Last: {formatRelativeTime(webhook.lastTriggeredAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => handleTest(webhook.id)}
                disabled={testing === webhook.id}
                title="Send test"
              >
                <Play className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onViewLogs(webhook.id)}
                title="View logs"
              >
                <FileText className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(webhook)}
                title="Edit"
              >
                <Edit className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => handleDelete(webhook.id)}
                disabled={deleting === webhook.id}
                className="text-red-400 hover:text-red-300"
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WebhookList } from "@/components/webhooks/webhook-list";
import { WebhookForm } from "@/components/webhooks/webhook-form";
import { WebhookLogs } from "@/components/webhooks/webhook-logs";

interface Agent {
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
  agent: { id: string; name: string };
}

type ViewState =
  | { type: "list" }
  | { type: "logs"; webhookId: string; webhookName: string };

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<Webhook | null>(null);
  const [view, setView] = useState<ViewState>({ type: "list" });

  const fetchWebhooks = useCallback(async () => {
    try {
      const res = await fetch("/api/webhooks");
      if (res.ok) {
        const data = await res.json();
        setWebhooks(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAgents = useCallback(async () => {
    try {
      const res = await fetch("/api/agents");
      if (res.ok) {
        const data = await res.json();
        setAgents(data.map((a: Agent) => ({ id: a.id, name: a.name })));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchWebhooks();
    fetchAgents();
  }, [fetchWebhooks, fetchAgents]);

  const handleSave = async (data: {
    id?: string;
    name: string;
    agentId: string;
    repoUrl: string;
    events: string[];
    branchFilter: string;
    actionType: string;
    messageTemplate: string;
  }) => {
    const url = data.id ? `/api/webhooks/${data.id}` : "/api/webhooks";
    const method = data.id ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      await fetchWebhooks();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/webhooks/${id}`, { method: "DELETE" });
    if (res.ok) {
      setWebhooks((prev) => prev.filter((w) => w.id !== id));
    }
  };

  const handleTest = async (id: string) => {
    await fetch(`/api/webhooks/${id}/test`, { method: "POST" });
    await fetchWebhooks();
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    const res = await fetch(`/api/webhooks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    if (res.ok) {
      setWebhooks((prev) =>
        prev.map((w) => (w.id === id ? { ...w, enabled } : w))
      );
    }
  };

  const handleEdit = (webhook: Webhook) => {
    setEditingWebhook(webhook);
    setFormOpen(true);
  };

  const handleViewLogs = (id: string) => {
    const webhook = webhooks.find((w) => w.id === id);
    if (webhook) {
      setView({ type: "logs", webhookId: id, webhookName: webhook.name });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GitBranch className="size-5 text-zinc-400" />
          <div>
            <h1 className="text-xl font-bold text-zinc-50">Git Webhooks</h1>
            <p className="text-xs text-zinc-500">
              Trigger agents from GitHub events
            </p>
          </div>
        </div>

        {view.type === "list" && (
          <Button
            onClick={() => {
              setEditingWebhook(null);
              setFormOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-1.5 size-4" />
            New Webhook
          </Button>
        )}
      </div>

      {loading && (
        <div className="py-12 text-center text-sm text-zinc-600">
          Loading webhooks...
        </div>
      )}

      {!loading && view.type === "list" && (
        <WebhookList
          webhooks={webhooks}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onTest={handleTest}
          onViewLogs={handleViewLogs}
          onToggle={handleToggle}
        />
      )}

      {view.type === "logs" && (
        <WebhookLogs
          webhookId={view.webhookId}
          webhookName={view.webhookName}
          onBack={() => setView({ type: "list" })}
        />
      )}

      <WebhookForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingWebhook(null);
        }}
        onSave={handleSave}
        webhook={editingWebhook}
        agents={agents}
      />
    </div>
  );
}

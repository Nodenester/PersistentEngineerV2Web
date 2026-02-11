"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const GITHUB_EVENTS = [
  "push",
  "pull_request",
  "issues",
  "issue_comment",
  "create",
  "delete",
  "release",
  "workflow_run",
] as const;

const TEMPLATE_VARIABLES =
  "{event}, {action}, {repo}, {branch}, {sender}, {url}, {title}, {body}, {number}, {commits}";

interface Agent {
  id: string;
  name: string;
}

interface WebhookData {
  id?: string;
  name: string;
  agentId: string;
  repoUrl: string;
  webhookSecret?: string;
  events: string[];
  branchFilter: string;
  actionType: string;
  messageTemplate: string;
}

interface WebhookFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: WebhookData) => Promise<void>;
  webhook?: WebhookData | null;
  agents: Agent[];
}

export function WebhookForm({ open, onClose, onSave, webhook, agents }: WebhookFormProps) {
  const isEdit = !!webhook?.id;

  const [name, setName] = useState("");
  const [agentId, setAgentId] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["push"]);
  const [branchFilter, setBranchFilter] = useState("");
  const [actionType, setActionType] = useState("PROMPT_AGENT");
  const [messageTemplate, setMessageTemplate] = useState(
    "New {event} on {repo} ({branch}) by {sender}:\n{commits}"
  );
  const [saving, setSaving] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (webhook) {
      setName(webhook.name);
      setAgentId(webhook.agentId);
      setRepoUrl(webhook.repoUrl);
      setEvents(webhook.events);
      setBranchFilter(webhook.branchFilter || "");
      setActionType(webhook.actionType);
      setMessageTemplate(webhook.messageTemplate);
    } else {
      setName("");
      setAgentId(agents[0]?.id ?? "");
      setRepoUrl("");
      setEvents(["push"]);
      setBranchFilter("");
      setActionType("PROMPT_AGENT");
      setMessageTemplate("New {event} on {repo} ({branch}) by {sender}:\n{commits}");
    }
  }, [webhook, agents, open]);

  const toggleEvent = (event: string) => {
    setEvents((prev) =>
      prev.includes(event)
        ? prev.filter((e) => e !== event)
        : [...prev, event]
    );
  };

  const handleCopy = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async () => {
    if (!name || !agentId || !repoUrl || events.length === 0 || !messageTemplate) return;
    setSaving(true);
    try {
      await onSave({
        id: webhook?.id,
        name,
        agentId,
        repoUrl,
        events,
        branchFilter,
        actionType,
        messageTemplate,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const webhookUrl = webhook?.id
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/github?id=${webhook.id}`
    : "(will be generated after saving)";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg border-zinc-800 bg-zinc-950 text-zinc-50">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Webhook" : "Create Webhook"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {/* Name */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Deploy on Push"
              className="border-zinc-700 bg-zinc-900 text-zinc-50"
            />
          </div>

          {/* Repo URL */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Repository URL</label>
            <Input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/user/repo"
              className="border-zinc-700 bg-zinc-900 text-zinc-50"
            />
          </div>

          {/* Webhook URL (read-only, for copy) */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Webhook URL</label>
            <div className="flex gap-2">
              <Input
                value={webhookUrl}
                readOnly
                className="border-zinc-700 bg-zinc-900/50 text-zinc-400 text-xs"
              />
              {webhook?.id && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleCopy(webhookUrl, "url")}
                  className="shrink-0"
                >
                  {copiedField === "url" ? (
                    <Check className="size-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Secret (read-only for edit) */}
          {webhook?.webhookSecret && (
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Webhook Secret</label>
              <div className="flex gap-2">
                <Input
                  value={webhook.webhookSecret}
                  readOnly
                  type="password"
                  className="border-zinc-700 bg-zinc-900/50 text-zinc-400 text-xs font-mono"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleCopy(webhook.webhookSecret!, "secret")}
                  className="shrink-0"
                >
                  {copiedField === "secret" ? (
                    <Check className="size-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Events */}
          <div>
            <label className="mb-1.5 block text-xs text-zinc-400">Events</label>
            <div className="flex flex-wrap gap-2">
              {GITHUB_EVENTS.map((event) => (
                <button
                  key={event}
                  onClick={() => toggleEvent(event)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    events.includes(event)
                      ? "border-blue-500/50 bg-blue-500/10 text-blue-400"
                      : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {event}
                </button>
              ))}
            </div>
          </div>

          {/* Branch filter */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Branch Filter (regex, optional)
            </label>
            <Input
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              placeholder="e.g. main|develop|feature/.*"
              className="border-zinc-700 bg-zinc-900 text-zinc-50 font-mono text-xs"
            />
          </div>

          {/* Target agent */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Target Agent</label>
            <Select value={agentId} onValueChange={setAgentId}>
              <SelectTrigger className="border-zinc-700 bg-zinc-900 text-zinc-50">
                <SelectValue placeholder="Select agent" />
              </SelectTrigger>
              <SelectContent className="border-zinc-700 bg-zinc-900">
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Action type */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Action Type</label>
            <Select value={actionType} onValueChange={setActionType}>
              <SelectTrigger className="border-zinc-700 bg-zinc-900 text-zinc-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-zinc-700 bg-zinc-900">
                <SelectItem value="PROMPT_AGENT">Prompt Agent (send as task)</SelectItem>
                <SelectItem value="SEND_MESSAGE">Send Message</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Message template */}
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Message Template</label>
            <Textarea
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              rows={4}
              className="border-zinc-700 bg-zinc-900 text-zinc-50 font-mono text-xs"
              placeholder="New push to {repo} on {branch} by {sender}"
            />
            <p className="mt-1 text-[10px] text-zinc-600">
              Variables: {TEMPLATE_VARIABLES}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={saving || !name || !agentId || !repoUrl || events.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving ? "Saving..." : isEdit ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

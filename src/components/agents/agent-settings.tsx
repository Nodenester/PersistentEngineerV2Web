"use client";

import { useState } from "react";
import { Save, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { type Agent } from "@/store/agents";
import { useAgents } from "@/store/agents";
import { formatRelativeTime } from "@/lib/utils";

interface AgentSettingsProps {
  agent: Agent;
  onUpdate: (agent: Agent) => void;
}

export function AgentSettings({ agent, onUpdate }: AgentSettingsProps) {
  const { removeAgent } = useAgents();
  const [systemPrompt, setSystemPrompt] = useState("");
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [agentTeamsEnabled, setAgentTeamsEnabled] = useState(false);

  // Workspace form
  const [wsName, setWsName] = useState("");
  const [wsRepo, setWsRepo] = useState("");
  const [wsBranch, setWsBranch] = useState("main");

  const handleSavePrompt = async () => {
    setSavingPrompt(true);
    try {
      const res = await fetch(`/api/agents/${agent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemPrompt }),
      });
      if (res.ok) {
        const updated = await res.json();
        onUpdate(updated);
      }
    } catch {
      // ignore
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/agents/${agent.id}`, { method: "DELETE" });
      if (res.ok) {
        removeAgent(agent.id);
        window.location.href = "/dashboard";
      }
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdateClaude = async () => {
    setUpdating(true);
    try {
      await fetch(`/api/agents/${agent.id}/update-claude`, { method: "POST" });
    } catch {
      // ignore
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleAgentTeams = async (enabled: boolean) => {
    setAgentTeamsEnabled(enabled);
    try {
      await fetch(`/api/agents/${agent.id}/teams/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
    } catch {
      // revert on failure
      setAgentTeamsEnabled(!enabled);
    }
  };

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim() || !wsRepo.trim()) return;
    try {
      await fetch(`/api/agents/${agent.id}/workspaces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: wsName.trim(),
          repoUrl: wsRepo.trim(),
          branch: wsBranch.trim() || "main",
        }),
      });
      setWsName("");
      setWsRepo("");
      setWsBranch("main");
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Agent Info */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <h3 className="mb-3 text-sm font-medium text-zinc-300">Agent Info</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500">ID</span>
            <span className="font-mono text-xs text-zinc-400">{agent.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Mode</span>
            <Badge variant="outline" className="text-xs">
              {agent.mode}
            </Badge>
          </div>
          {agent.containerId && (
            <div className="flex justify-between">
              <span className="text-zinc-500">Container</span>
              <span className="font-mono text-xs text-zinc-400">
                {agent.containerId.slice(0, 12)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-zinc-500">Created</span>
            <span className="text-zinc-400">
              {formatRelativeTime(agent.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* System Prompt */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <h3 className="mb-3 text-sm font-medium text-zinc-300">
          System Prompt
        </h3>
        <Textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="Enter system instructions..."
          rows={4}
          className="mb-3 border-zinc-700 bg-zinc-950 text-zinc-50"
        />
        <Button
          onClick={handleSavePrompt}
          disabled={savingPrompt}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Save className="size-3.5" />
          {savingPrompt ? "Saving..." : "Save"}
        </Button>
      </div>

      {/* Add Workspace */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <h3 className="mb-3 text-sm font-medium text-zinc-300">
          Add Workspace
        </h3>
        <form onSubmit={handleAddWorkspace} className="space-y-3">
          <Input
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            placeholder="Workspace name"
            className="border-zinc-700 bg-zinc-950 text-zinc-50"
          />
          <Input
            value={wsRepo}
            onChange={(e) => setWsRepo(e.target.value)}
            placeholder="Repository URL"
            className="border-zinc-700 bg-zinc-950 text-zinc-50"
          />
          <Input
            value={wsBranch}
            onChange={(e) => setWsBranch(e.target.value)}
            placeholder="Branch"
            className="border-zinc-700 bg-zinc-950 text-zinc-50"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!wsName.trim() || !wsRepo.trim()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Add Workspace
          </Button>
        </form>
      </div>

      <Separator className="bg-zinc-800" />

      {/* Claude Code Agent Teams */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-zinc-300">Claude Code Agent Teams</h3>
          <p className="text-xs text-zinc-500">
            Enable experimental agent teams feature. Allows this agent to spawn and coordinate
            multiple Claude Code instances for complex parallel tasks.
          </p>
          <div className="flex items-center gap-2">
            <Switch
              checked={agentTeamsEnabled}
              onCheckedChange={handleToggleAgentTeams}
            />
            <span className="text-sm text-zinc-400">
              {agentTeamsEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>
        </div>
      </div>

      <Separator className="bg-zinc-800" />

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          onClick={handleUpdateClaude}
          disabled={updating}
          variant="outline"
          size="sm"
          className="border-zinc-700 text-zinc-300"
        >
          <RefreshCw className={`size-3.5 ${updating ? "animate-spin" : ""}`} />
          {updating ? "Updating..." : "Update Claude Code"}
        </Button>

        <Button
          onClick={() => setDeleteOpen(true)}
          variant="destructive"
          size="sm"
        >
          <Trash2 className="size-3.5" />
          Delete Agent
        </Button>
      </div>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-50">Delete Agent</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Are you sure you want to delete &quot;{agent.name}&quot;? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              className="border-zinc-700 text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

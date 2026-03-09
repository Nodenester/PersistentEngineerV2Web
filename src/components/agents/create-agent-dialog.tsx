"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAgents } from "@/store/agents";
import { useWorkspaceStore } from "@/store/workspace";
import { ImageSelector } from "@/components/agents/image-selector";

interface RemoteServer {
  id: string;
  name: string;
  host: string;
}

interface CreateAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateAgentDialog({ open, onOpenChange }: CreateAgentDialogProps) {
  const { addAgent } = useAgents();
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"CONTAINER" | "LOCAL" | "REMOTE">("CONTAINER");
  const [apiKey, setApiKey] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [remoteServerId, setRemoteServerId] = useState("");
  const [authMode, setAuthMode] = useState<"subscription" | "apikey">("subscription");
  const [imageTag, setImageTag] = useState("pe-v2-agent:latest");
  const [remoteServers, setRemoteServers] = useState<RemoteServer[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "REMOTE" && open) {
      fetch("/api/remote-servers")
        .then((r) => (r.ok ? r.json() : []))
        .then(setRemoteServers)
        .catch(() => setRemoteServers([]));
    }
  }, [mode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        mode,
        authMode: mode === "CONTAINER" ? authMode : undefined,
        apiKey: authMode === "apikey" ? apiKey || undefined : undefined,
        systemPrompt: systemPrompt || undefined,
        workspaceId: activeWorkspaceId || undefined,
        imageTag: mode === "CONTAINER" && imageTag !== "pe-v2-agent:latest" ? imageTag : undefined,
      };
      if (mode === "REMOTE" && remoteServerId) {
        body.remoteServerId = remoteServerId;
      }

      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create agent");
      }

      const agent = await res.json();
      addAgent(agent);
      resetForm();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setName("");
    setMode("CONTAINER");
    setAuthMode("subscription");
    setApiKey("");
    setSystemPrompt("");
    setRemoteServerId("");
    setImageTag("pe-v2-agent:latest");
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-900 border-zinc-800 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-zinc-50">Create Agent</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Configure and launch a new persistent agent.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-agent"
              required
              className="border-zinc-700 bg-zinc-950 text-zinc-50"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Mode</label>
            <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
              <SelectTrigger className="border-zinc-700 bg-zinc-950 text-zinc-50 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-700">
                <SelectItem value="CONTAINER">Container</SelectItem>
                <SelectItem value="LOCAL">Local</SelectItem>
                <SelectItem value="REMOTE">Remote</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {mode === "CONTAINER" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Authentication</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode("subscription")}
                  className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    authMode === "subscription"
                      ? "border-blue-500 bg-blue-500/20 text-blue-400"
                      : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  Host Subscription
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("apikey")}
                  className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    authMode === "apikey"
                      ? "border-blue-500 bg-blue-500/20 text-blue-400"
                      : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  API Key
                </button>
              </div>
              {authMode === "subscription" ? (
                <p className="text-xs text-zinc-500">
                  Agent will use your local Claude login (~/.claude)
                </p>
              ) : (
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="border-zinc-700 bg-zinc-950 text-zinc-50"
                />
              )}
            </div>
          )}

          {mode === "CONTAINER" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Docker Image</label>
              <ImageSelector value={imageTag} onValueChange={setImageTag} />
            </div>
          )}

          {mode !== "CONTAINER" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">
                API Key
              </label>
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="border-zinc-700 bg-zinc-950 text-zinc-50"
              />
            </div>
          )}

          {mode === "REMOTE" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">
                Remote Server
              </label>
              <Select value={remoteServerId} onValueChange={setRemoteServerId}>
                <SelectTrigger className="border-zinc-700 bg-zinc-950 text-zinc-50 w-full">
                  <SelectValue placeholder="Select a server" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700">
                  {remoteServers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.host})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">
              System Prompt
            </label>
            <Textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Optional system instructions..."
              rows={3}
              className="border-zinc-700 bg-zinc-950 text-zinc-50"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-zinc-700 text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

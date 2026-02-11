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
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"CONTAINER" | "LOCAL" | "REMOTE">("CONTAINER");
  const [apiKey, setApiKey] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [remoteServerId, setRemoteServerId] = useState("");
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
        apiKey: apiKey || undefined,
        systemPrompt: systemPrompt || undefined,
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
    setApiKey("");
    setSystemPrompt("");
    setRemoteServerId("");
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

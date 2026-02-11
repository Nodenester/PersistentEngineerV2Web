"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const PRESET_COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#22C55E" },
  { name: "Red", value: "#EF4444" },
  { name: "Purple", value: "#A855F7" },
  { name: "Amber", value: "#F59E0B" },
  { name: "Cyan", value: "#06B6D4" },
  { name: "Pink", value: "#EC4899" },
  { name: "Indigo", value: "#6366F1" },
];

const STATE_DOT: Record<string, string> = {
  IDLE: "bg-emerald-500",
  WORKING: "bg-blue-500",
  ERROR: "bg-red-500",
  OFFLINE: "bg-zinc-600",
  STARTING: "bg-amber-500",
  STOPPING: "bg-amber-500",
};

interface Agent {
  id: string;
  name: string;
  state: string;
}

interface TeamFormData {
  id?: string;
  name: string;
  description: string;
  color: string;
  agentIds: string[];
}

interface TeamFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: TeamFormData) => Promise<void>;
  initialData?: TeamFormData;
}

export function TeamForm({ open, onClose, onSubmit, initialData }: TeamFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [selectedAgents, setSelectedAgents] = useState<Set<string>>(new Set());
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setDescription(initialData.description);
        setColor(initialData.color);
        setSelectedAgents(new Set(initialData.agentIds));
      } else {
        setName("");
        setDescription("");
        setColor("#3B82F6");
        setSelectedAgents(new Set());
      }

      // Fetch all agents
      setLoading(true);
      fetch("/api/agents")
        .then((r) => r.json())
        .then((data) => setAgents(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open, initialData]);

  const toggleAgent = (id: string) => {
    setSelectedAgents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!name.trim() || submitting) return;
    setSubmitting(true);

    try {
      await onSubmit({
        id: initialData?.id,
        name: name.trim(),
        description: description.trim(),
        color,
        agentIds: Array.from(selectedAgents),
      });
      onClose();
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-50 max-w-md">
        <DialogHeader>
          <DialogTitle>
            {initialData?.id ? "Edit Team" : "Create Team"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">
              Team Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Frontend Team"
              className="border-zinc-700 bg-zinc-800 text-zinc-50"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
              rows={2}
              className="resize-none border-zinc-700 bg-zinc-800 text-zinc-50"
            />
          </div>

          {/* Color */}
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  className={cn(
                    "size-7 rounded-full border-2 transition-all",
                    color === c.value
                      ? "border-white scale-110"
                      : "border-transparent hover:border-zinc-600"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          {/* Agent selection */}
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">
              Agents ({selectedAgents.size} selected)
            </label>
            {loading ? (
              <div className="text-xs text-zinc-600 py-2">Loading agents...</div>
            ) : agents.length === 0 ? (
              <div className="text-xs text-zinc-600 py-2">No agents available</div>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-md border border-zinc-700 bg-zinc-800 divide-y divide-zinc-700/50">
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className={cn(
                      "flex items-center gap-2 w-full px-3 py-2 text-left transition-colors",
                      selectedAgents.has(agent.id)
                        ? "bg-blue-500/10"
                        : "hover:bg-zinc-700/50"
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-4 items-center justify-center rounded border",
                        selectedAgents.has(agent.id)
                          ? "border-blue-500 bg-blue-600"
                          : "border-zinc-600"
                      )}
                    >
                      {selectedAgents.has(agent.id) && (
                        <svg
                          className="size-2.5 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                    <span
                      className={cn(
                        "size-2 rounded-full shrink-0",
                        STATE_DOT[agent.state] || "bg-zinc-600"
                      )}
                    />
                    <span className="text-sm text-zinc-200 truncate">
                      {agent.name}
                    </span>
                    <span className="text-[10px] text-zinc-500 ml-auto">
                      {agent.state.toLowerCase()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-zinc-700 text-zinc-300"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!name.trim() || submitting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {submitting
              ? "Saving..."
              : initialData?.id
                ? "Save Changes"
                : "Create Team"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Plus,
  Check,
  ChevronDown,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useWorkspaceStore, type AgentWorkspace } from "@/store/workspace";
import { cn } from "@/lib/utils";

const WORKSPACE_COLORS = [
  "#3B82F6", // blue
  "#10B981", // emerald
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // violet
  "#EC4899", // pink
  "#06B6D4", // cyan
  "#F97316", // orange
];

interface WorkspaceSwitcherProps {
  collapsed?: boolean;
}

export function WorkspaceSwitcher({ collapsed }: WorkspaceSwitcherProps) {
  const {
    workspaces,
    activeWorkspaceId,
    fetchWorkspaces,
    setActiveWorkspace,
    addWorkspace,
  } = useWorkspaceStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(WORKSPACE_COLORS[0]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const active = workspaces.find((w) => w.id === activeWorkspaceId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), color: newColor }),
      });
      if (res.ok) {
        const ws: AgentWorkspace = await res.json();
        addWorkspace(ws);
        setActiveWorkspace(ws.id);
        setCreateOpen(false);
        setNewName("");
        setNewColor(WORKSPACE_COLORS[0]);
      }
    } catch {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  if (collapsed) {
    return (
      <div className="flex justify-center px-2 py-1">
        <div
          className="flex size-8 items-center justify-center rounded-md"
          style={{ backgroundColor: active?.color || "#3B82F6" }}
        >
          <Briefcase className="size-3.5 text-white" />
        </div>
      </div>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between gap-2 px-3 py-2 text-left"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="flex size-5 shrink-0 items-center justify-center rounded"
                style={{ backgroundColor: active?.color || "#3B82F6" }}
              >
                {active?.icon ? (
                  <span className="text-xs">{active.icon}</span>
                ) : (
                  <Briefcase className="size-3 text-white" />
                )}
              </div>
              <span className="truncate text-sm font-medium text-zinc-200">
                {active?.name || "All Agents"}
              </span>
            </div>
            <ChevronDown className="size-3.5 shrink-0 text-zinc-500" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="start"
          className="w-[220px] bg-zinc-900 border-zinc-700"
        >
          {/* All agents (no workspace filter) */}
          <DropdownMenuItem
            onClick={() => setActiveWorkspace(null)}
            className="gap-2"
          >
            <Globe className="size-4 text-zinc-400" />
            <span className="flex-1">All Agents</span>
            {activeWorkspaceId === null && (
              <Check className="size-3.5 text-blue-400" />
            )}
          </DropdownMenuItem>

          {workspaces.length > 0 && <DropdownMenuSeparator className="bg-zinc-700" />}

          {workspaces.map((ws) => (
            <DropdownMenuItem
              key={ws.id}
              onClick={() => setActiveWorkspace(ws.id)}
              className="gap-2"
            >
              <div
                className="flex size-4 items-center justify-center rounded"
                style={{ backgroundColor: ws.color }}
              >
                {ws.icon ? (
                  <span className="text-[10px]">{ws.icon}</span>
                ) : (
                  <Briefcase className="size-2.5 text-white" />
                )}
              </div>
              <span className="flex-1 truncate">{ws.name}</span>
              {activeWorkspaceId === ws.id && (
                <Check className="size-3.5 text-blue-400" />
              )}
            </DropdownMenuItem>
          ))}

          <DropdownMenuSeparator className="bg-zinc-700" />

          <DropdownMenuItem onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="size-4 text-zinc-400" />
            <span>New Workspace</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create workspace dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-zinc-50">New Workspace</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="My Workspace"
                required
                className="border-zinc-700 bg-zinc-950 text-zinc-50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Color</label>
              <div className="flex gap-2">
                {WORKSPACE_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewColor(color)}
                    className={cn(
                      "size-7 rounded-md transition-all",
                      newColor === color && "ring-2 ring-white ring-offset-2 ring-offset-zinc-900"
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="border-zinc-700 text-zinc-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating || !newName.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {creating ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

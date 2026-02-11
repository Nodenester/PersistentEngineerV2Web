"use client";

import { useEffect, useState } from "react";
import {
  FolderGit2,
  Plus,
  Trash2,
  ArrowRightLeft,
  GitBranch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface Workspace {
  id: string;
  name: string;
  repoUrl: string;
  branch: string;
  active: boolean;
}

interface WorkspaceSidebarProps {
  agentId: string;
  onAddClick?: () => void;
}

export function WorkspaceSidebar({ agentId, onAddClick }: WorkspaceSidebarProps) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/agents/${agentId}/workspaces`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setWorkspaces)
      .catch(() => setWorkspaces([]))
      .finally(() => setLoading(false));
  }, [agentId]);

  const handleSwitch = async (wsId: string) => {
    try {
      const res = await fetch(
        `/api/agents/${agentId}/workspaces/${wsId}/switch`,
        { method: "POST" }
      );
      if (res.ok) {
        setWorkspaces((prev) =>
          prev.map((ws) => ({ ...ws, active: ws.id === wsId }))
        );
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (wsId: string) => {
    try {
      const res = await fetch(
        `/api/agents/${agentId}/workspaces/${wsId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setWorkspaces((prev) => prev.filter((ws) => ws.id !== wsId));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex h-full flex-col rounded-lg border border-zinc-800 bg-zinc-900">
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-xs font-medium text-zinc-400">Workspaces</span>
        <Button
          variant="ghost"
          size="icon-xs"
          className="text-zinc-500 hover:text-zinc-300"
          onClick={onAddClick}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <Separator className="bg-zinc-800" />

      <ScrollArea className="flex-1">
        {loading ? (
          <div className="p-3 text-xs text-zinc-600">Loading...</div>
        ) : workspaces.length === 0 ? (
          <div className="p-3 text-center text-xs text-zinc-600">
            No workspaces
          </div>
        ) : (
          <div className="space-y-0.5 p-1">
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                className={cn(
                  "group flex items-start gap-2 rounded-md px-2.5 py-2 transition-colors",
                  ws.active
                    ? "bg-zinc-800"
                    : "hover:bg-zinc-800/50"
                )}
              >
                <FolderGit2
                  className={cn(
                    "mt-0.5 size-3.5 shrink-0",
                    ws.active ? "text-blue-400" : "text-zinc-600"
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "truncate text-xs font-medium",
                        ws.active ? "text-zinc-200" : "text-zinc-400"
                      )}
                    >
                      {ws.name}
                    </span>
                    {ws.active && (
                      <span className="size-1.5 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-zinc-600">
                    <GitBranch className="size-2.5" />
                    {ws.branch}
                  </div>
                </div>
                <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  {!ws.active && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-zinc-500 hover:text-zinc-300"
                      onClick={() => handleSwitch(ws.id)}
                    >
                      <ArrowRightLeft className="size-3" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-zinc-500 hover:text-red-400"
                    onClick={() => handleDelete(ws.id)}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Session {
  id: string;
  name: string;
  state: "IDLE" | "WORKING" | "ERROR" | "STOPPED";
}

interface SessionTabsProps {
  agentId: string;
  sessions: Session[];
  activeSessionId: string | null;
  onSessionChange: (sessionId: string) => void;
  onCreateSession: (name: string) => void;
  onCloseSession: (sessionId: string) => void;
}

const STATE_COLORS: Record<Session["state"], string> = {
  IDLE: "bg-emerald-500",
  WORKING: "bg-blue-500 animate-pulse",
  ERROR: "bg-red-500",
  STOPPED: "bg-zinc-600",
};

export function SessionTabs({
  sessions,
  activeSessionId,
  onSessionChange,
  onCreateSession,
  onCloseSession,
}: SessionTabsProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");

  const activeSessions = sessions.filter((s) => s.state !== "STOPPED");

  const handleCreate = () => {
    const name = newName.trim() || `Session ${sessions.length + 1}`;
    onCreateSession(name);
    setCreateOpen(false);
    setNewName("");
  };

  if (activeSessions.length <= 1 && sessions.length <= 1) {
    // Show a minimal bar with just the + button when there's 0 or 1 session
    return (
      <div className="flex items-center gap-1 border-b border-zinc-800 bg-zinc-900/30 px-2 py-1">
        {activeSessions.map((session) => (
          <button
            key={session.id}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs bg-zinc-800 text-zinc-200"
          >
            <span className={cn("size-1.5 rounded-full", STATE_COLORS[session.state])} />
            <span>{session.name}</span>
          </button>
        ))}
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
        >
          <Plus className="size-3" />
          <span>New</span>
        </button>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-w-sm border-zinc-800 bg-zinc-950 text-zinc-50">
            <DialogHeader>
              <DialogTitle>New Session</DialogTitle>
            </DialogHeader>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Session name"
              className="border-zinc-700 bg-zinc-900 text-zinc-50"
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700">
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 border-b border-zinc-800 bg-zinc-900/30 px-2 py-1 overflow-x-auto">
      <button
        onClick={() => setCreateOpen(true)}
        className="flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
      >
        <Plus className="size-3" />
        <span>New</span>
      </button>

      <div className="mx-1 h-4 w-px bg-zinc-800" />

      {activeSessions.map((session) => {
        const isActive = session.id === activeSessionId;
        return (
          <div
            key={session.id}
            className={cn(
              "group flex shrink-0 items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors cursor-pointer",
              isActive
                ? "bg-zinc-700 text-zinc-100"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            )}
          >
            <button
              onClick={() => onSessionChange(session.id)}
              className="flex items-center gap-1.5"
            >
              <span className={cn("size-1.5 rounded-full", STATE_COLORS[session.state])} />
              <span>{session.name}</span>
            </button>

            {activeSessions.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseSession(session.id);
                }}
                className="ml-0.5 rounded p-0.5 text-zinc-600 opacity-0 hover:text-zinc-300 group-hover:opacity-100 transition-all"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        );
      })}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm border-zinc-800 bg-zinc-950 text-zinc-50">
          <DialogHeader>
            <DialogTitle>New Session</DialogTitle>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Session name"
            className="border-zinc-700 bg-zinc-900 text-zinc-50"
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700">
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Columns2,
  MessageSquare,
  Monitor,
  Maximize2,
  Camera,
  Square,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAgentEvents } from "@/hooks/use-agent-events";
import { ChatView } from "@/components/agents/chat-view";
import { TerminalView } from "@/components/agents/terminal-view";
import { VncView } from "@/components/agents/vnc-view";
import { AgentSettings } from "@/components/agents/agent-settings";
import { AgentTeamsView } from "@/components/agents/agent-teams-view";
import { AgentInbox } from "@/components/agents/agent-inbox";
import { ResourceMonitor } from "@/components/agents/resource-monitor";
import { SessionTabs } from "@/components/agents/session-tabs";
import { type Agent } from "@/store/agents";
import { cn } from "@/lib/utils";

interface Session {
  id: string;
  name: string;
  state: "IDLE" | "WORKING" | "ERROR" | "STOPPED";
}

type ViewMode = "tabs" | "split" | "fullscreen";

const STATE_STYLES: Record<
  Agent["state"],
  { bg: string; text: string; label: string }
> = {
  IDLE: { bg: "bg-emerald-500/20", text: "text-emerald-400", label: "Idle" },
  WORKING: { bg: "bg-blue-500/20", text: "text-blue-400", label: "Working" },
  ERROR: { bg: "bg-red-500/20", text: "text-red-400", label: "Error" },
  OFFLINE: { bg: "bg-zinc-500/20", text: "text-zinc-400", label: "Offline" },
  STARTING: { bg: "bg-amber-500/20", text: "text-amber-400", label: "Starting" },
  STOPPING: { bg: "bg-amber-500/20", text: "text-amber-400", label: "Stopping" },
};

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = params.id as string;
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("tabs");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const { isConnected, cliLines, agentState } = useAgentEvents(agentId);

  // Fetch unread count for inbox badge
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/inbox/unread-count`);
      if (!res.ok) return;
      const data = await res.json();
      setUnreadCount(data.count);
    } catch {
      // ignore
    }
  }, [agentId]);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/sessions`);
      if (!res.ok) return;
      const data: Session[] = await res.json();
      setSessions(data);
      // If no active session is set, pick the first non-stopped one
      if (!activeSessionId || !data.find((s) => s.id === activeSessionId)) {
        const active = data.find((s) => s.state !== "STOPPED");
        if (active) setActiveSessionId(active.id);
      }
    } catch {
      // ignore
    }
  }, [agentId, activeSessionId]);

  useEffect(() => {
    fetch(`/api/agents/${agentId}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then(setAgent)
      .catch(() => router.push("/dashboard"))
      .finally(() => setLoading(false));
  }, [agentId, router]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (agent && agentState && agentState !== "unknown") {
      setAgent((prev) =>
        prev ? { ...prev, state: agentState as Agent["state"] } : prev
      );
    }
  }, [agentState, agent]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const handleScreenshot = async () => {
    try {
      await fetch(`/api/agents/${agentId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "screenshot" }),
      });
    } catch { /* ignore */ }
  };

  const handleStop = async () => {
    try {
      await fetch(`/api/agents/${agentId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "stop" }),
      });
    } catch { /* ignore */ }
  };

  const handleCreateSession = async (name: string) => {
    try {
      const res = await fetch(`/api/agents/${agentId}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const session = await res.json();
        setSessions((prev) => [...prev, session]);
        setActiveSessionId(session.id);
        // Activate it on daemon side
        await fetch(`/api/agents/${agentId}/sessions/${session.id}/activate`, {
          method: "POST",
        });
      }
    } catch { /* ignore */ }
  };

  const handleCloseSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/agents/${agentId}/sessions/${sessionId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, state: "STOPPED" as const } : s))
        );
        if (activeSessionId === sessionId) {
          const remaining = sessions.filter((s) => s.id !== sessionId && s.state !== "STOPPED");
          setActiveSessionId(remaining[0]?.id ?? null);
        }
      }
    } catch { /* ignore */ }
  };

  const handleSessionChange = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    try {
      await fetch(`/api/agents/${agentId}/sessions/${sessionId}/activate`, {
        method: "POST",
      });
    } catch { /* ignore */ }
  };

  if (loading || !agent) {
    return (
      <div className="flex h-full items-center justify-center text-zinc-500">
        Loading agent...
      </div>
    );
  }

  const stateStyle = STATE_STYLES[agent.state] ?? STATE_STYLES.OFFLINE;
  const hasVnc = agent.mode === "CONTAINER";

  // Fullscreen VNC mode
  if (viewMode === "fullscreen") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950">
        <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-zinc-200">{agent.name}</span>
            <Badge className={cn(stateStyle.bg, stateStyle.text, "text-xs")}>
              {stateStyle.label}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleScreenshot}>
              <Camera className="size-3.5" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setViewMode("tabs")}>
              Exit Fullscreen
            </Button>
          </div>
        </div>
        <div className="flex-1">
          <VncView agent={agent} />
        </div>
      </div>
    );
  }

  // Split view mode: Chat left + VNC right
  if (viewMode === "split") {
    return (
      <div className="flex h-full flex-col -m-6">
        {/* Compact header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 shrink-0 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon-xs" className="text-zinc-400 hover:text-zinc-50">
                <ArrowLeft className="size-3.5" />
              </Button>
            </Link>
            <span className="text-sm font-semibold text-zinc-100 truncate max-w-[150px]">{agent.name}</span>
            <Badge className={cn(stateStyle.bg, stateStyle.text, "text-[10px] px-1.5 py-0", agent.state === "WORKING" && "animate-pulse")}>
              {stateStyle.label}
            </Badge>
            <span className={cn("size-1.5 rounded-full", isConnected ? "bg-emerald-400" : "bg-zinc-600")} />
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-xs" onClick={handleScreenshot} title="Screenshot">
              <Camera className="size-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={handleStop}
              disabled={agent.state !== "WORKING"}
              title="Stop task"
            >
              <Square className="size-3" />
            </Button>

            <div className="w-px h-4 bg-zinc-700 mx-1" />

            {/* View mode buttons */}
            <button
              onClick={() => setViewMode("tabs")}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
              title="Tab view"
            >
              <MessageSquare className="size-3.5" />
            </button>
            <button
              onClick={() => setViewMode("split")}
              className="p-1 rounded bg-zinc-700 text-white transition-colors"
              title="Split view"
            >
              <Columns2 className="size-3.5" />
            </button>
            {hasVnc && (
              <button
                onClick={() => setViewMode("fullscreen")}
                className="p-1 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Fullscreen VNC"
              >
                <Maximize2 className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Split content */}
        <div className="flex flex-1 min-h-0">
          {/* Left: Chat + Terminal tabs */}
          <div className="flex flex-col w-[40%] min-w-[300px] border-r border-zinc-800">
            <Tabs defaultValue="chat" className="flex flex-1 flex-col min-h-0">
              <TabsList className="bg-zinc-900 border-b border-zinc-800 rounded-none w-full justify-start px-2 shrink-0">
                <TabsTrigger value="chat" className="text-xs">Chat</TabsTrigger>
                <TabsTrigger value="terminal" className="text-xs">Terminal</TabsTrigger>
                <TabsTrigger value="inbox" className="text-xs relative">
                  Inbox
                  {unreadCount > 0 && (
                    <span className="ml-1 inline-flex size-4 items-center justify-center rounded-full bg-blue-600 text-[9px] text-white">
                      {unreadCount}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="teams" className="text-xs">Teams</TabsTrigger>
                <TabsTrigger value="settings" className="text-xs">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="chat" className="flex-1 min-h-0 m-0">
                <ChatView agentId={agentId} agentState={agent.state} sessionId={activeSessionId} />
              </TabsContent>
              <TabsContent value="terminal" className="flex-1 min-h-0 m-0">
                <TerminalView cliLines={cliLines} />
              </TabsContent>
              <TabsContent value="inbox" className="flex-1 min-h-0 m-0">
                <AgentInbox agentId={agentId} />
              </TabsContent>
              <TabsContent value="teams" className="flex-1 min-h-0 m-0 overflow-y-auto p-3">
                <AgentTeamsView agentId={agentId} />
              </TabsContent>
              <TabsContent value="settings" className="flex-1 min-h-0 m-0 overflow-y-auto p-3">
                <AgentSettings agent={agent} onUpdate={setAgent} />
              </TabsContent>
            </Tabs>
          </div>

          {/* Right: VNC */}
          <div className="flex-1 min-w-[300px]">
            <VncView agent={agent} />
          </div>
        </div>
      </div>
    );
  }

  // Default tabs view
  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center gap-4">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon-sm" className="text-zinc-400 hover:text-zinc-50">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-zinc-50">{agent.name}</h1>
        </div>

        {/* Action buttons */}
        <Button variant="ghost" size="sm" onClick={handleScreenshot} title="Request screenshot">
          <Camera className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleStop}
          disabled={agent.state !== "WORKING"}
          title="Stop task"
          className="text-red-400 hover:text-red-300"
        >
          <Square className="size-3.5" />
          Stop
        </Button>

        <div className="w-px h-5 bg-zinc-700" />

        {/* View mode toggle */}
        <div className="flex items-center border border-zinc-700 rounded-md overflow-hidden">
          <button
            onClick={() => setViewMode("tabs")}
            className="p-1.5 bg-zinc-700 text-white"
            title="Tab view"
          >
            <MessageSquare className="size-3.5" />
          </button>
          {hasVnc && (
            <>
              <button
                onClick={() => setViewMode("split")}
                className="p-1.5 text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Split view (Chat + VNC)"
              >
                <Columns2 className="size-3.5" />
              </button>
              <button
                onClick={() => setViewMode("fullscreen")}
                className="p-1.5 text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Fullscreen VNC"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </>
          )}
        </div>

        <Badge
          className={cn(stateStyle.bg, stateStyle.text, agent.state === "WORKING" && "animate-pulse")}
        >
          {stateStyle.label}
        </Badge>
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <span className={cn("size-1.5 rounded-full", isConnected ? "bg-emerald-500" : "bg-zinc-600")} />
          {isConnected ? "Live" : "Offline"}
        </div>
      </div>

      {/* Session tabs */}
      <SessionTabs
        agentId={agentId}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSessionChange={handleSessionChange}
        onCreateSession={handleCreateSession}
        onCloseSession={handleCloseSession}
      />

      {/* Tabs */}
      <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="bg-zinc-900 border border-zinc-800 w-fit">
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="terminal">Terminal</TabsTrigger>
          <TabsTrigger value="vnc">VNC</TabsTrigger>
          <TabsTrigger value="inbox" className="relative">
            Inbox
            {unreadCount > 0 && (
              <span className="ml-1 inline-flex size-4 items-center justify-center rounded-full bg-blue-600 text-[9px] text-white">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="teams">Teams</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="min-h-0 flex-1">
          <ChatView agentId={agentId} agentState={agent.state} sessionId={activeSessionId} />
        </TabsContent>
        <TabsContent value="terminal" className="min-h-0 flex-1">
          <TerminalView cliLines={cliLines} />
        </TabsContent>
        <TabsContent value="vnc" className="min-h-0 flex-1">
          <VncView agent={agent} />
        </TabsContent>
        <TabsContent value="inbox" className="min-h-0 flex-1">
          <AgentInbox agentId={agentId} />
        </TabsContent>
        <TabsContent value="teams" className="min-h-0 flex-1 overflow-y-auto">
          <AgentTeamsView agentId={agentId} />
        </TabsContent>
        <TabsContent value="settings" className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
            <AgentSettings agent={agent} onUpdate={setAgent} />
            {agent.mode === "CONTAINER" && (
              <ResourceMonitor agentId={agentId} />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

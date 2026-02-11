"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAgents } from "@/store/agents";
import { useWebSocket } from "@/hooks/use-websocket";
import { cn } from "@/lib/utils";

export function Header() {
  const agents = useAgents((s) => s.agents);
  const { isConnected } = useWebSocket();

  const total = agents.length;
  const working = agents.filter((a) => a.state === "WORKING").length;
  const idle = agents.filter((a) => a.state === "IDLE").length;
  const errored = agents.filter((a) => a.state === "ERROR").length;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
            {total} Total
          </Badge>
          {working > 0 && (
            <Badge className="bg-blue-600/20 text-blue-400 border-blue-600/30">
              {working} Active
            </Badge>
          )}
          {idle > 0 && (
            <Badge className="bg-emerald-600/20 text-emerald-400 border-emerald-600/30">
              {idle} Idle
            </Badge>
          )}
          {errored > 0 && (
            <Badge className="bg-red-600/20 text-red-400 border-red-600/30">
              {errored} Error
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* WebSocket connection indicator */}
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span
            className={cn(
              "size-2 rounded-full",
              isConnected ? "bg-emerald-500" : "bg-zinc-600"
            )}
          />
          {isConnected ? "Connected" : "Disconnected"}
        </div>

        <Link href="/settings">
          <Button variant="ghost" size="icon-sm" className="text-zinc-400 hover:text-zinc-50">
            <Settings className="size-4" />
          </Button>
        </Link>
      </div>
    </header>
  );
}

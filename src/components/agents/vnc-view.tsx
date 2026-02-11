"use client";

import { useState } from "react";
import { ExternalLink, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Agent } from "@/store/agents";

interface VncViewProps {
  agent: Agent;
}

export function VncView({ agent }: VncViewProps) {
  const [loaded, setLoaded] = useState(false);

  if (agent.mode !== "CONTAINER") {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
        <Monitor className="mb-3 size-10 text-zinc-700" />
        <p className="text-sm text-zinc-500">
          VNC is only available for container agents
        </p>
      </div>
    );
  }

  if (!agent.vncUrl) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
        <Monitor className="mb-3 size-10 text-zinc-700" />
        <p className="text-sm text-zinc-500">
          No VNC URL available for this agent
        </p>
        <p className="mt-1 text-xs text-zinc-600">
          The agent may still be starting up
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2">
        <span className="text-xs text-zinc-400">Desktop View</span>
        <Button
          variant="ghost"
          size="xs"
          className="text-zinc-400 hover:text-zinc-50"
          onClick={() => window.open(agent.vncUrl, "_blank")}
        >
          <ExternalLink className="size-3" />
          Open in new tab
        </Button>
      </div>

      {!loaded && (
        <div className="absolute inset-0 top-9 flex items-center justify-center bg-zinc-950 text-sm text-zinc-600">
          Loading desktop...
        </div>
      )}

      <iframe
        src={agent.vncUrl}
        className="flex-1 w-full border-0"
        onLoad={() => setLoaded(true)}
        title="Agent VNC Desktop"
        sandbox="allow-scripts allow-same-origin"
      />
    </div>
  );
}

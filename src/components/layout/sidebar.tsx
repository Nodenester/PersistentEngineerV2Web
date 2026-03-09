"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Plug,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bot,
  Monitor,
  Activity,
  Clock,
  Users,
  GitBranch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { useAgents, type Agent } from "@/store/agents";
import { useWorkspaceStore } from "@/store/workspace";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/mission-control", label: "Mission Control", icon: Monitor },
  { href: "/schedules", label: "Schedules", icon: Clock },
  { href: "/webhooks", label: "Webhooks", icon: GitBranch },
  { href: "/monitoring", label: "Monitoring", icon: Activity },
  { href: "/teams", label: "Teams", icon: Users },
  { href: "/mcp", label: "MCP Servers", icon: Plug },
  { href: "/settings", label: "Settings", icon: Settings },
];

const STATE_DOT_COLORS: Record<Agent["state"], string> = {
  IDLE: "bg-emerald-500",
  WORKING: "bg-blue-500",
  ERROR: "bg-red-500",
  OFFLINE: "bg-zinc-500",
  STARTING: "bg-amber-500",
  STOPPING: "bg-amber-500",
};

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const agents = useAgents((s) => s.agents);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  // Filter agents by active workspace
  const filteredAgents = activeWorkspaceId
    ? agents.filter((a) => a.workspaceId === activeWorkspaceId)
    : agents;

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-zinc-800 bg-zinc-950 transition-all duration-200",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Brand */}
      <div className="flex h-14 items-center gap-3 px-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white text-sm">
          PE
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate font-semibold text-zinc-50 text-sm">
              PE V2
            </div>
            <div className="truncate text-zinc-500 text-[10px]">
              Agent Mission Control
            </div>
          </div>
        )}
      </div>

      <Separator className="bg-zinc-800" />

      {/* Workspace Switcher */}
      <div className="px-2 py-1.5">
        <WorkspaceSwitcher collapsed={collapsed} />
      </div>

      <Separator className="bg-zinc-800" />

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          const link = (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-zinc-800 text-zinc-50"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-50"
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }

          return link;
        })}
      </nav>

      <Separator className="bg-zinc-800" />

      {/* Agent quick list */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Agents
          </span>
        </div>
      )}

      <ScrollArea className="flex-1 px-2">
        <div className="flex flex-col gap-0.5 py-1">
          {filteredAgents.map((agent) => {
            const item = (
              <Link
                key={agent.id}
                href={`/agents/${agent.id}`}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                  pathname === `/agents/${agent.id}`
                    ? "bg-zinc-800 text-zinc-50"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-300"
                )}
              >
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    STATE_DOT_COLORS[agent.state]
                  )}
                />
                {!collapsed && (
                  <span className="truncate">{agent.name}</span>
                )}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={agent.id}>
                  <TooltipTrigger asChild>{item}</TooltipTrigger>
                  <TooltipContent side="right">
                    {agent.name} ({agent.state.toLowerCase()})
                  </TooltipContent>
                </Tooltip>
              );
            }

            return item;
          })}

          {filteredAgents.length === 0 && !collapsed && (
            <div className="px-3 py-4 text-center text-xs text-zinc-600">
              No agents yet
            </div>
          )}
        </div>
      </ScrollArea>

      <Separator className="bg-zinc-800" />

      {/* Collapse toggle */}
      <div className="p-2">
        <Button
          variant="ghost"
          size="icon-sm"
          className="w-full text-zinc-400 hover:text-zinc-50"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? (
            <ChevronRight className="size-4" />
          ) : (
            <ChevronLeft className="size-4" />
          )}
        </Button>
      </div>
    </aside>
  );
}

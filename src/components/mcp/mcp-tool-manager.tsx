'use client'

import { useMemo } from 'react'
import { AlertTriangle, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { McpTool } from '@/lib/mcp-registry'

interface McpToolManagerProps {
  serverName: string
  tools: McpTool[]
  allowedTools: string[]
  onAllowedToolsChange: (tools: string[]) => void
}

export function McpToolManager({
  serverName,
  tools,
  allowedTools,
  onAllowedToolsChange,
}: McpToolManagerProps) {
  const enabledCount = useMemo(() => {
    if (allowedTools.length === 0) return tools.length
    return allowedTools.length
  }, [allowedTools, tools])

  const isToolEnabled = (toolName: string) => {
    if (allowedTools.length === 0) return true
    return allowedTools.includes(toolName)
  }

  function handleToggleTool(toolName: string, enabled: boolean) {
    let next: string[]
    if (allowedTools.length === 0) {
      // First toggle: start from all tools enabled, then remove the toggled one
      next = enabled
        ? tools.map((t) => t.name)
        : tools.filter((t) => t.name !== toolName).map((t) => t.name)
    } else {
      next = enabled
        ? [...allowedTools, toolName]
        : allowedTools.filter((n) => n !== toolName)
    }
    onAllowedToolsChange(next)
  }

  function handleEnableAll() {
    // Empty array means all enabled (backwards compatible)
    onAllowedToolsChange([])
  }

  function handleDisableAll() {
    onAllowedToolsChange(['__none__'])
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-zinc-400">
          {enabledCount}/{tools.length} tools enabled
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-zinc-400 hover:text-zinc-200"
            onClick={handleEnableAll}
          >
            <Check className="size-3 mr-0.5" />
            All
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-zinc-400 hover:text-zinc-200"
            onClick={handleDisableAll}
          >
            <X className="size-3 mr-0.5" />
            None
          </Button>
        </div>
      </div>

      <div className="space-y-0.5">
        {tools.map((tool) => {
          const enabled = isToolEnabled(tool.name)
          return (
            <div
              key={tool.name}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-md hover:bg-zinc-800/50 transition-colors"
            >
              <Switch
                checked={enabled}
                onCheckedChange={(checked) =>
                  handleToggleTool(tool.name, checked)
                }
                className="scale-75"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-xs font-mono ${
                      enabled ? 'text-zinc-200' : 'text-zinc-500'
                    }`}
                  >
                    {tool.name}
                  </span>
                  {tool.dangerous && (
                    <AlertTriangle className="size-3 text-amber-500 shrink-0" />
                  )}
                </div>
                <p className="text-[10px] text-zinc-500 truncate">
                  {tool.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

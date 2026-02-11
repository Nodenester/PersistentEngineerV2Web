'use client'

import { BarChart3 } from 'lucide-react'

export function McpToolStats() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="size-5 text-zinc-400" />
        <h3 className="text-lg font-medium text-zinc-100">Tool Usage Statistics</h3>
      </div>

      <div className="border border-zinc-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-900 border-b border-zinc-800">
              <th className="text-left py-2 px-4 text-zinc-400 font-medium">Tool Name</th>
              <th className="text-left py-2 px-4 text-zinc-400 font-medium">Usage Count</th>
              <th className="text-left py-2 px-4 text-zinc-400 font-medium">Last Used</th>
              <th className="text-left py-2 px-4 text-zinc-400 font-medium">Avg Duration</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={4} className="py-12 text-center">
                <div className="flex flex-col items-center gap-2 text-zinc-500">
                  <BarChart3 className="size-8 opacity-30" />
                  <p>Tool usage statistics will be available after agents run tasks</p>
                  <p className="text-xs">Statistics are collected automatically during agent execution</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

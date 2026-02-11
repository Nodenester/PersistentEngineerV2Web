export interface McpPreset {
  id: string
  name: string
  description: string
  icon: string
  servers: string[]
  toolOverrides?: Record<string, { allowedTools: string[] }>
}

export const MCP_PRESETS: McpPreset[] = [
  {
    id: 'full-developer',
    name: 'Full Developer',
    description: 'All development tools, memory, and documentation lookup',
    icon: 'Rocket',
    servers: [
      'filesystem',
      'code-structure-analyzer',
      'git-publisher',
      'context7',
      'playwright',
      'agent-memory',
      'claude-memory',
      'agent-network',
      'desktop-control',
    ],
  },
  {
    id: 'read-only-researcher',
    name: 'Read-Only Researcher',
    description: 'Research and analysis with no write access',
    icon: 'BookOpen',
    servers: ['filesystem', 'context7', 'agent-memory', 'claude-memory'],
    toolOverrides: {
      filesystem: {
        allowedTools: ['read_file', 'list_directory', 'search_files', 'get_file_info'],
      },
    },
  },
  {
    id: 'browser-automator',
    name: 'Browser Automator',
    description: 'Web browsing, scraping, and desktop automation',
    icon: 'Globe',
    servers: ['playwright', 'desktop-control', 'filesystem', 'agent-memory'],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Just filesystem and memory for lightweight tasks',
    icon: 'Minimize2',
    servers: ['filesystem', 'agent-memory'],
  },
  {
    id: 'ai-enhanced',
    name: 'AI Enhanced',
    description: 'All AI tools for maximum reasoning capability',
    icon: 'Sparkles',
    servers: [
      'agent-memory',
      'claude-memory',
      'recurrent-lm',
      'sequential-thinking',
      'context7',
      'filesystem',
    ],
  },
]

export function getPreset(id: string): McpPreset | undefined {
  return MCP_PRESETS.find((p) => p.id === id)
}

export function getPresetList(): McpPreset[] {
  return MCP_PRESETS
}

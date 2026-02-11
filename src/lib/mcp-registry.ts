export interface McpServerEntry {
  name: string
  description: string
  category: 'filesystem' | 'development' | 'automation' | 'ai' | 'networking'
  defaultConfig: Record<string, unknown>
  configSchema: Record<string, unknown>
}

const MCP_REGISTRY: McpServerEntry[] = [
  {
    name: 'filesystem',
    description: 'Read, write, and manage files and directories',
    category: 'filesystem',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic/mcp-filesystem'],
      allowedPaths: ['/workspace'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        allowedPaths: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'desktop-control',
    description: 'Control desktop UI via mouse/keyboard for GUI automation',
    category: 'automation',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic/mcp-desktop-control'],
      display: ':1',
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        display: { type: 'string' },
      },
    },
  },
  {
    name: 'code-structure-analyzer',
    description: 'Analyze code structure, dependencies, and architecture',
    category: 'development',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-code-structure-analyzer'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'agent-memory',
    description: 'Persistent memory store for agent context across sessions',
    category: 'ai',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-agent-memory'],
      storagePath: '/workspace/.memory',
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        storagePath: { type: 'string' },
      },
    },
  },
  {
    name: 'git-publisher',
    description: 'Git operations: commit, push, branch management, PR creation',
    category: 'development',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-git-publisher'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        githubToken: { type: 'string' },
      },
    },
  },
  {
    name: 'context7',
    description: 'Query up-to-date documentation for any library or framework',
    category: 'development',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@context7/mcp-server'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'playwright',
    description: 'Browser automation for testing and web scraping',
    category: 'automation',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic/mcp-playwright'],
      headless: true,
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        headless: { type: 'boolean' },
      },
    },
  },
  {
    name: 'agent-network',
    description: 'Inter-agent communication and task delegation',
    category: 'networking',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-agent-network'],
      redisUrl: 'redis://localhost:6381',
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        redisUrl: { type: 'string' },
      },
    },
  },
]

export function getMcpRegistry(): McpServerEntry[] {
  return MCP_REGISTRY
}

export function getMcpServer(name: string): McpServerEntry | undefined {
  return MCP_REGISTRY.find((s) => s.name === name)
}

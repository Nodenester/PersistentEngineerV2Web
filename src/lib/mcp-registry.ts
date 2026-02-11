export interface McpTool {
  name: string
  description: string
  dangerous?: boolean
  defaultEnabled: boolean
}

export interface McpServerEntry {
  name: string
  displayName: string
  description: string
  category: 'filesystem' | 'development' | 'automation' | 'ai' | 'networking' | 'database' | 'cloud' | 'custom'
  icon?: string
  defaultConfig: {
    command: string
    args: string[]
    env?: Record<string, string>
    [key: string]: unknown
  }
  configSchema: Record<string, unknown>
  tools: McpTool[]
  isDefault: boolean
  isBuiltIn: boolean
  npmPackage?: string
  version?: string
  tags: string[]
}

const MCP_REGISTRY: McpServerEntry[] = [
  // ── Filesystem ──────────────────────────────────────────────
  {
    name: 'filesystem',
    displayName: 'Filesystem',
    description: 'Read, write, and manage files and directories',
    category: 'filesystem',
    icon: 'FolderOpen',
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
    tools: [
      { name: 'read_file', description: 'Read contents of a file', defaultEnabled: true },
      { name: 'write_file', description: 'Write content to a file', defaultEnabled: true },
      { name: 'list_directory', description: 'List files and directories', defaultEnabled: true },
      { name: 'search_files', description: 'Search for files matching a pattern', defaultEnabled: true },
      { name: 'create_directory', description: 'Create a new directory', defaultEnabled: true },
      { name: 'move_file', description: 'Move or rename a file', defaultEnabled: true },
      { name: 'delete_file', description: 'Delete a file or directory', dangerous: true, defaultEnabled: true },
      { name: 'get_file_info', description: 'Get metadata about a file', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: '@anthropic/mcp-filesystem',
    tags: ['files', 'read', 'write', 'directory', 'storage'],
  },

  // ── Development ─────────────────────────────────────────────
  {
    name: 'code-structure-analyzer',
    displayName: 'Code Structure Analyzer',
    description: 'Analyze code structure, dependencies, and architecture',
    category: 'development',
    icon: 'Code2',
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
    tools: [
      { name: 'analyze_structure', description: 'Analyze project file structure', defaultEnabled: true },
      { name: 'find_dependencies', description: 'Find project dependencies', defaultEnabled: true },
      { name: 'analyze_imports', description: 'Analyze import graph', defaultEnabled: true },
      { name: 'find_symbols', description: 'Find functions, classes, and types', defaultEnabled: true },
      { name: 'get_call_graph', description: 'Get function call graph', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: 'mcp-code-structure-analyzer',
    tags: ['code', 'analysis', 'architecture', 'dependencies', 'ast'],
  },
  {
    name: 'git-publisher',
    displayName: 'Git Publisher',
    description: 'Git operations: commit, push, branch management, PR creation',
    category: 'development',
    icon: 'GitBranch',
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
    tools: [
      { name: 'git_status', description: 'Show working tree status', defaultEnabled: true },
      { name: 'git_add', description: 'Add files to staging area', defaultEnabled: true },
      { name: 'git_commit', description: 'Create a commit', defaultEnabled: true },
      { name: 'git_push', description: 'Push changes to remote', defaultEnabled: true },
      { name: 'git_pull', description: 'Pull changes from remote', defaultEnabled: true },
      { name: 'git_branch', description: 'List, create, or delete branches', defaultEnabled: true },
      { name: 'git_log', description: 'Show commit history', defaultEnabled: true },
      { name: 'git_diff', description: 'Show changes between commits', defaultEnabled: true },
      { name: 'git_reset', description: 'Reset current HEAD to a state', dangerous: true, defaultEnabled: true },
      { name: 'git_stash', description: 'Stash and restore changes', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: 'mcp-git-publisher',
    tags: ['git', 'version-control', 'github', 'commit', 'push', 'branch'],
  },
  {
    name: 'context7',
    displayName: 'Context7',
    description: 'Query up-to-date documentation for any library or framework',
    category: 'development',
    icon: 'BookOpen',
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
    tools: [
      { name: 'resolve_library_id', description: 'Resolve a library name to an ID', defaultEnabled: true },
      { name: 'query_docs', description: 'Query documentation for a library', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: '@context7/mcp-server',
    tags: ['documentation', 'docs', 'library', 'reference', 'api'],
  },
  {
    name: 'github',
    displayName: 'GitHub',
    description: 'GitHub API operations: issues, PRs, repos, actions',
    category: 'development',
    icon: 'Github',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic-ai/mcp-github'],
      env: { GITHUB_TOKEN: '' },
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        env: {
          type: 'object',
          properties: { GITHUB_TOKEN: { type: 'string' } },
        },
      },
    },
    tools: [
      { name: 'create_issue', description: 'Create a GitHub issue', defaultEnabled: true },
      { name: 'list_issues', description: 'List issues in a repository', defaultEnabled: true },
      { name: 'create_pull_request', description: 'Create a pull request', defaultEnabled: true },
      { name: 'list_pull_requests', description: 'List pull requests', defaultEnabled: true },
      { name: 'get_file_contents', description: 'Get file contents from a repo', defaultEnabled: true },
      { name: 'search_repositories', description: 'Search GitHub repositories', defaultEnabled: true },
      { name: 'list_commits', description: 'List recent commits', defaultEnabled: true },
      { name: 'get_pull_request_diff', description: 'Get PR diff', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: '@anthropic-ai/mcp-github',
    tags: ['github', 'issues', 'pull-requests', 'repos', 'ci'],
  },
  {
    name: 'docker',
    displayName: 'Docker',
    description: 'Docker container management: build, run, manage containers and images',
    category: 'development',
    icon: 'Container',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-docker'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'list_containers', description: 'List running containers', defaultEnabled: true },
      { name: 'run_container', description: 'Run a new container', defaultEnabled: true },
      { name: 'stop_container', description: 'Stop a running container', dangerous: true, defaultEnabled: true },
      { name: 'remove_container', description: 'Remove a container', dangerous: true, defaultEnabled: true },
      { name: 'list_images', description: 'List Docker images', defaultEnabled: true },
      { name: 'build_image', description: 'Build a Docker image', defaultEnabled: true },
      { name: 'container_logs', description: 'View container logs', defaultEnabled: true },
      { name: 'exec_command', description: 'Execute command in container', dangerous: true, defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'mcp-docker',
    tags: ['docker', 'containers', 'devops', 'deployment'],
  },

  // ── Automation ──────────────────────────────────────────────
  {
    name: 'desktop-control',
    displayName: 'Desktop Control',
    description: 'Control desktop UI via mouse/keyboard for GUI automation',
    category: 'automation',
    icon: 'Monitor',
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
    tools: [
      { name: 'screen_capture', description: 'Take a screenshot of the desktop', defaultEnabled: true },
      { name: 'mouse_click', description: 'Click at a screen position', dangerous: true, defaultEnabled: false },
      { name: 'mouse_move', description: 'Move mouse to position', defaultEnabled: true },
      { name: 'mouse_drag', description: 'Drag from one position to another', dangerous: true, defaultEnabled: false },
      { name: 'keyboard_type', description: 'Type text via keyboard', defaultEnabled: true },
      { name: 'keyboard_key', description: 'Press key combinations', defaultEnabled: true },
      { name: 'window_list', description: 'List open windows', defaultEnabled: true },
      { name: 'window_focus', description: 'Focus a specific window', defaultEnabled: true },
      { name: 'window_move', description: 'Move or resize a window', defaultEnabled: true },
      { name: 'window_resize', description: 'Resize a window', defaultEnabled: true },
      { name: 'clipboard_read', description: 'Read clipboard contents', defaultEnabled: true },
      { name: 'clipboard_write', description: 'Write to clipboard', defaultEnabled: true },
      { name: 'scroll', description: 'Scroll the screen', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    tags: ['desktop', 'gui', 'mouse', 'keyboard', 'screen', 'automation'],
  },
  {
    name: 'playwright',
    displayName: 'Playwright',
    description: 'Browser automation for testing and web scraping',
    category: 'automation',
    icon: 'Globe',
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
    tools: [
      { name: 'navigate', description: 'Navigate to a URL', defaultEnabled: true },
      { name: 'click', description: 'Click an element on the page', defaultEnabled: true },
      { name: 'fill', description: 'Fill an input field', defaultEnabled: true },
      { name: 'screenshot', description: 'Take a screenshot of the page', defaultEnabled: true },
      { name: 'evaluate', description: 'Execute JavaScript in the page', dangerous: true, defaultEnabled: true },
      { name: 'wait_for_selector', description: 'Wait for an element to appear', defaultEnabled: true },
      { name: 'get_text', description: 'Get text content of an element', defaultEnabled: true },
      { name: 'select_option', description: 'Select an option from a dropdown', defaultEnabled: true },
      { name: 'go_back', description: 'Navigate back in history', defaultEnabled: true },
      { name: 'go_forward', description: 'Navigate forward in history', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: '@anthropic/mcp-playwright',
    tags: ['browser', 'testing', 'scraping', 'web', 'automation'],
  },
  {
    name: 'puppeteer',
    displayName: 'Puppeteer',
    description: 'Browser automation alternative using Puppeteer',
    category: 'automation',
    icon: 'Globe',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-puppeteer'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'navigate', description: 'Navigate to a URL', defaultEnabled: true },
      { name: 'screenshot', description: 'Take a screenshot', defaultEnabled: true },
      { name: 'click', description: 'Click an element', defaultEnabled: true },
      { name: 'type', description: 'Type into an element', defaultEnabled: true },
      { name: 'evaluate', description: 'Execute JavaScript in page context', dangerous: true, defaultEnabled: true },
      { name: 'wait_for', description: 'Wait for selector or navigation', defaultEnabled: true },
      { name: 'pdf', description: 'Generate PDF from page', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'mcp-puppeteer',
    tags: ['browser', 'puppeteer', 'scraping', 'automation', 'headless'],
  },

  // ── AI & Memory ─────────────────────────────────────────────
  {
    name: 'agent-memory',
    displayName: 'Agent Memory',
    description: 'Persistent memory store for agent context across sessions',
    category: 'ai',
    icon: 'Brain',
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
    tools: [
      { name: 'store_memory', description: 'Store a key-value memory entry', defaultEnabled: true },
      { name: 'recall_memory', description: 'Recall a memory by key', defaultEnabled: true },
      { name: 'search_memory', description: 'Search memories by query', defaultEnabled: true },
      { name: 'list_memories', description: 'List all stored memory keys', defaultEnabled: true },
      { name: 'delete_memory', description: 'Delete a memory entry', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: 'mcp-agent-memory',
    tags: ['memory', 'persistence', 'context', 'session', 'recall'],
  },
  {
    name: 'claude-memory',
    displayName: 'Claude Memory',
    description: 'Persistent memory with semantic search powered by Claude',
    category: 'ai',
    icon: 'Sparkles',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic-ai/claude-memory'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'save_memory', description: 'Save a memory with semantic embedding', defaultEnabled: true },
      { name: 'search_memory', description: 'Semantic search across all memories', defaultEnabled: true },
      { name: 'list_memories', description: 'List all saved memories', defaultEnabled: true },
      { name: 'delete_memory', description: 'Delete a specific memory', defaultEnabled: true },
      { name: 'update_memory', description: 'Update an existing memory', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: false,
    npmPackage: '@anthropic-ai/claude-memory',
    tags: ['memory', 'semantic-search', 'embeddings', 'claude', 'persistence'],
  },
  {
    name: 'recurrent-lm',
    displayName: 'Recurrent LM',
    description: 'Recurrent language model plugin for enhanced reasoning',
    category: 'ai',
    icon: 'Repeat',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'recurrent-lm-mcp'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'generate', description: 'Generate text with recurrent LM', defaultEnabled: true },
      { name: 'summarize', description: 'Summarize long text passages', defaultEnabled: true },
      { name: 'analyze', description: 'Analyze text for patterns and insights', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: false,
    npmPackage: 'recurrent-lm-mcp',
    tags: ['ai', 'language-model', 'reasoning', 'generation'],
  },
  {
    name: 'hexstrike-ai',
    displayName: 'HexStrike AI',
    description: 'HexStrike AI toolkit for advanced AI-powered operations',
    category: 'ai',
    icon: 'Hexagon',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'hexstrike-ai-mcp'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'analyze_code', description: 'AI-powered code analysis', defaultEnabled: true },
      { name: 'generate_tests', description: 'Auto-generate test cases', defaultEnabled: true },
      { name: 'detect_vulnerabilities', description: 'Scan for security vulnerabilities', defaultEnabled: true },
      { name: 'optimize_code', description: 'Suggest code optimizations', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'hexstrike-ai-mcp',
    tags: ['ai', 'security', 'testing', 'code-analysis', 'optimization'],
  },
  {
    name: 'sequential-thinking',
    displayName: 'Sequential Thinking',
    description: 'Step-by-step reasoning with structured thought chains',
    category: 'ai',
    icon: 'ListOrdered',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic-ai/mcp-sequential-thinking'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'think_step', description: 'Add a reasoning step to the chain', defaultEnabled: true },
      { name: 'get_chain', description: 'Get the full reasoning chain', defaultEnabled: true },
      { name: 'reset_chain', description: 'Reset the reasoning chain', defaultEnabled: true },
      { name: 'branch_thought', description: 'Create a branch in reasoning', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: '@anthropic-ai/mcp-sequential-thinking',
    tags: ['reasoning', 'thinking', 'chain-of-thought', 'logic', 'step-by-step'],
  },

  // ── Networking ──────────────────────────────────────────────
  {
    name: 'agent-network',
    displayName: 'Agent Network',
    description: 'Inter-agent communication and task delegation',
    category: 'networking',
    icon: 'Network',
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
    tools: [
      { name: 'send_message', description: 'Send message to another agent', defaultEnabled: true },
      { name: 'broadcast_message', description: 'Broadcast message to all agents', defaultEnabled: true },
      { name: 'list_agents', description: 'List available agents', defaultEnabled: true },
      { name: 'delegate_task', description: 'Delegate a task to another agent', defaultEnabled: true },
      { name: 'check_inbox', description: 'Check incoming messages', defaultEnabled: true },
    ],
    isDefault: true,
    isBuiltIn: true,
    npmPackage: 'mcp-agent-network',
    tags: ['agents', 'messaging', 'delegation', 'network', 'communication'],
  },
  {
    name: 'fetch',
    displayName: 'Fetch',
    description: 'HTTP fetch operations for making web requests',
    category: 'networking',
    icon: 'Download',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic-ai/mcp-fetch'],
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
      },
    },
    tools: [
      { name: 'fetch_url', description: 'Fetch content from a URL', defaultEnabled: true },
      { name: 'fetch_json', description: 'Fetch and parse JSON from a URL', defaultEnabled: true },
      { name: 'post_request', description: 'Make a POST request', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: '@anthropic-ai/mcp-fetch',
    tags: ['http', 'fetch', 'api', 'web', 'request', 'rest'],
  },
  {
    name: 'slack',
    displayName: 'Slack',
    description: 'Slack messaging and channel management',
    category: 'networking',
    icon: 'MessageSquare',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-slack'],
      env: { SLACK_BOT_TOKEN: '' },
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        env: {
          type: 'object',
          properties: { SLACK_BOT_TOKEN: { type: 'string' } },
        },
      },
    },
    tools: [
      { name: 'send_message', description: 'Send a Slack message', defaultEnabled: true },
      { name: 'list_channels', description: 'List available channels', defaultEnabled: true },
      { name: 'read_messages', description: 'Read messages from a channel', defaultEnabled: true },
      { name: 'create_channel', description: 'Create a new channel', defaultEnabled: true },
      { name: 'upload_file', description: 'Upload a file to Slack', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'mcp-slack',
    tags: ['slack', 'messaging', 'chat', 'notifications', 'team'],
  },
  {
    name: 'brave-search',
    displayName: 'Brave Search',
    description: 'Web search powered by Brave Search API',
    category: 'networking',
    icon: 'Search',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-brave-search'],
      env: { BRAVE_API_KEY: '' },
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        env: {
          type: 'object',
          properties: { BRAVE_API_KEY: { type: 'string' } },
        },
      },
    },
    tools: [
      { name: 'web_search', description: 'Search the web', defaultEnabled: true },
      { name: 'news_search', description: 'Search for news articles', defaultEnabled: true },
      { name: 'image_search', description: 'Search for images', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'mcp-brave-search',
    tags: ['search', 'web', 'brave', 'news', 'research'],
  },

  // ── Database ────────────────────────────────────────────────
  {
    name: 'postgres',
    displayName: 'PostgreSQL',
    description: 'PostgreSQL database operations and queries',
    category: 'database',
    icon: 'Database',
    defaultConfig: {
      command: 'npx',
      args: ['-y', '@anthropic-ai/mcp-postgres'],
      env: { DATABASE_URL: '' },
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        env: {
          type: 'object',
          properties: { DATABASE_URL: { type: 'string' } },
        },
      },
    },
    tools: [
      { name: 'query', description: 'Execute a SQL query', dangerous: true, defaultEnabled: true },
      { name: 'list_tables', description: 'List database tables', defaultEnabled: true },
      { name: 'describe_table', description: 'Describe table schema', defaultEnabled: true },
      { name: 'insert', description: 'Insert rows into a table', defaultEnabled: true },
      { name: 'update', description: 'Update rows in a table', dangerous: true, defaultEnabled: true },
      { name: 'delete', description: 'Delete rows from a table', dangerous: true, defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: '@anthropic-ai/mcp-postgres',
    tags: ['database', 'sql', 'postgres', 'postgresql', 'query'],
  },
  {
    name: 'redis',
    displayName: 'Redis',
    description: 'Redis key-value store operations',
    category: 'database',
    icon: 'Database',
    defaultConfig: {
      command: 'npx',
      args: ['-y', 'mcp-redis'],
      env: { REDIS_URL: 'redis://localhost:6379' },
    },
    configSchema: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        args: { type: 'array', items: { type: 'string' } },
        env: {
          type: 'object',
          properties: { REDIS_URL: { type: 'string' } },
        },
      },
    },
    tools: [
      { name: 'get', description: 'Get a value by key', defaultEnabled: true },
      { name: 'set', description: 'Set a key-value pair', defaultEnabled: true },
      { name: 'del', description: 'Delete a key', dangerous: true, defaultEnabled: true },
      { name: 'keys', description: 'List keys matching a pattern', defaultEnabled: true },
      { name: 'hget', description: 'Get hash field value', defaultEnabled: true },
      { name: 'hset', description: 'Set hash field value', defaultEnabled: true },
      { name: 'publish', description: 'Publish a message to a channel', defaultEnabled: true },
    ],
    isDefault: false,
    isBuiltIn: false,
    npmPackage: 'mcp-redis',
    tags: ['redis', 'cache', 'key-value', 'pub-sub', 'database'],
  },
]

// ── Helper Functions ──────────────────────────────────────────

export function getMcpRegistry(): McpServerEntry[] {
  return MCP_REGISTRY
}

export function getMcpServer(name: string): McpServerEntry | undefined {
  return MCP_REGISTRY.find((s) => s.name === name)
}

export function getMcpServersByCategory(category: McpServerEntry['category']): McpServerEntry[] {
  return MCP_REGISTRY.filter((s) => s.category === category)
}

export function searchMcpServers(query: string): McpServerEntry[] {
  const q = query.toLowerCase()
  return MCP_REGISTRY.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.displayName.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q))
  )
}

export function getDefaultServers(): McpServerEntry[] {
  return MCP_REGISTRY.filter((s) => s.isDefault)
}

export function getAllCategories(): McpServerEntry['category'][] {
  return [...new Set(MCP_REGISTRY.map((s) => s.category))]
}

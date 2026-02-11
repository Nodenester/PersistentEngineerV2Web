import { Client } from 'ssh2'
import type { RemoteServer } from '@prisma/client'

interface ExecResult {
  stdout: string
  stderr: string
  code: number
}

function createConnection(server: RemoteServer): Promise<Client> {
  return new Promise((resolve, reject) => {
    const conn = new Client()
    conn
      .on('ready', () => resolve(conn))
      .on('error', (err) => reject(err))
      .connect({
        host: server.host,
        port: server.port,
        username: server.username,
        privateKey: server.sshKey,
      })
  })
}

function execCommand(conn: Client, command: string): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err)

      let stdout = ''
      let stderr = ''

      stream
        .on('close', (code: number) => {
          resolve({ stdout, stderr, code: code ?? 0 })
        })
        .on('data', (data: Buffer) => {
          stdout += data.toString()
        })
        .stderr.on('data', (data: Buffer) => {
          stderr += data.toString()
        })
    })
  })
}

export async function testConnection(
  server: RemoteServer
): Promise<{ success: boolean; error?: string }> {
  try {
    const conn = await createConnection(server)
    const result = await execCommand(conn, 'echo "connection_ok"')
    conn.end()
    return {
      success: result.stdout.trim() === 'connection_ok',
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}

export async function executeCommand(
  server: RemoteServer,
  command: string
): Promise<ExecResult> {
  const conn = await createConnection(server)
  try {
    const result = await execCommand(conn, command)
    return result
  } finally {
    conn.end()
  }
}

export async function deployAgent(
  server: RemoteServer,
  agentId: string
): Promise<ExecResult> {
  const conn = await createConnection(server)
  try {
    // Create agent directory
    await execCommand(conn, `mkdir -p /opt/pe-v2/agents/${agentId}`)

    // Copy daemon files via SCP
    await new Promise<void>((resolve, reject) => {
      conn.sftp((err, sftp) => {
        if (err) return reject(err)

        const daemonScript = `#!/bin/bash
cd /opt/pe-v2/agents/${agentId}
export AGENT_ID="${agentId}"
export REDIS_URL="${process.env.REDIS_URL || 'redis://localhost:6381'}"
nohup node daemon.js > daemon.log 2>&1 &
echo $! > daemon.pid
`
        const stream = sftp.createWriteStream(
          `/opt/pe-v2/agents/${agentId}/start.sh`
        )
        stream.on('close', () => resolve())
        stream.on('error', (e: Error) => reject(e))
        stream.end(daemonScript)
      })
    })

    // Make executable and start
    await execCommand(
      conn,
      `chmod +x /opt/pe-v2/agents/${agentId}/start.sh`
    )
    const result = await execCommand(
      conn,
      `bash /opt/pe-v2/agents/${agentId}/start.sh`
    )

    return result
  } finally {
    conn.end()
  }
}

export async function stopRemoteAgent(
  server: RemoteServer,
  agentId: string
): Promise<ExecResult> {
  const conn = await createConnection(server)
  try {
    const result = await execCommand(
      conn,
      `if [ -f /opt/pe-v2/agents/${agentId}/daemon.pid ]; then kill $(cat /opt/pe-v2/agents/${agentId}/daemon.pid) 2>/dev/null; rm /opt/pe-v2/agents/${agentId}/daemon.pid; echo "stopped"; else echo "no pid file"; fi`
    )
    return result
  } finally {
    conn.end()
  }
}

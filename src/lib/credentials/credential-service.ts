import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

const ALGORITHM = 'aes-256-gcm'

function getEncryptionKey(): Buffer {
  const keyHex = process.env.CREDENTIAL_ENCRYPTION_KEY
  if (keyHex && keyHex.length === 64) {
    return Buffer.from(keyHex, 'hex')
  }
  // Fallback: derive a stable key from a seed (not ideal for production)
  return crypto.createHash('sha256').update('pe-v2-default-key').digest()
}

function encrypt(text: string): { iv: string; encrypted: string; tag: string } {
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const tag = cipher.getAuthTag().toString('hex')

  return {
    iv: iv.toString('hex'),
    encrypted,
    tag,
  }
}

function decrypt(encrypted: string, iv: string, tag: string): string {
  const key = getEncryptionKey()
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, 'hex')
  )
  decipher.setAuthTag(Buffer.from(tag, 'hex'))

  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

interface StoredCredential {
  iv: string
  encrypted: string
  tag: string
}

interface CredentialStore {
  [key: string]: StoredCredential
}

async function getCredentialStore(teamId: string): Promise<CredentialStore> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true },
  })
  if (!team) throw new Error('Team not found')

  // We store credentials in a separate key-value approach using the team's description
  // field as JSON. For a production system, use a separate model.
  // Here we use a simpler approach: store in the Team model via a raw query
  // or use the AgentMessage table. For simplicity, we'll use a team metadata approach.

  // Use a simple file-like approach with the existing schema:
  // Store credentials as encrypted JSON in a special AgentMessage with teamId
  const credMessage = await prisma.agentMessage.findFirst({
    where: {
      teamId,
      fromAgentId: '__system__',
      toAgentId: '__credentials__',
    },
  })

  if (!credMessage) return {}

  try {
    return JSON.parse(credMessage.content) as CredentialStore
  } catch {
    return {}
  }
}

async function setCredentialStore(teamId: string, store: CredentialStore) {
  const existing = await prisma.agentMessage.findFirst({
    where: {
      teamId,
      fromAgentId: '__system__',
      toAgentId: '__credentials__',
    },
  })

  const content = JSON.stringify(store)

  if (existing) {
    await prisma.agentMessage.update({
      where: { id: existing.id },
      data: { content },
    })
  } else {
    await prisma.agentMessage.create({
      data: {
        teamId,
        fromAgentId: '__system__',
        toAgentId: '__credentials__',
        content,
      },
    })
  }
}

export async function listCredentialKeys(teamId: string): Promise<string[]> {
  const store = await getCredentialStore(teamId)
  return Object.keys(store)
}

export async function setCredential(
  teamId: string,
  key: string,
  value: string
) {
  const store = await getCredentialStore(teamId)
  store[key] = encrypt(value)
  await setCredentialStore(teamId, store)
}

export async function getCredential(
  teamId: string,
  key: string
): Promise<string | null> {
  const store = await getCredentialStore(teamId)
  const entry = store[key]
  if (!entry) return null
  return decrypt(entry.encrypted, entry.iv, entry.tag)
}

export async function deleteCredential(teamId: string, key: string) {
  const store = await getCredentialStore(teamId)
  delete store[key]
  await setCredentialStore(teamId, store)
}

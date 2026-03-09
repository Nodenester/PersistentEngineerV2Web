import { prisma } from '@/lib/prisma'

export interface GitTokenInfo {
  provider: string
  username: string
  accessToken: string
}

/**
 * Find the best matching Git account token for a given repo URL.
 * Checks workspace-scoped accounts first, then global accounts.
 */
export async function getTokenForRepo(
  repoUrl: string,
  workspaceId?: string | null
): Promise<GitTokenInfo | null> {
  // Determine provider from URL
  let provider = 'github'
  if (repoUrl.includes('gitlab')) provider = 'gitlab'
  else if (repoUrl.includes('bitbucket')) provider = 'bitbucket'

  // Try workspace-scoped account first
  if (workspaceId) {
    const wsAccount = await prisma.gitAccount.findFirst({
      where: { workspaceId, provider },
      orderBy: { updatedAt: 'desc' },
    })

    if (wsAccount) {
      return {
        provider: wsAccount.provider,
        username: wsAccount.username,
        accessToken: wsAccount.accessToken,
      }
    }
  }

  // Fall back to global (no workspace) account
  const globalAccount = await prisma.gitAccount.findFirst({
    where: { provider, workspaceId: null },
    orderBy: { updatedAt: 'desc' },
  })

  if (globalAccount) {
    return {
      provider: globalAccount.provider,
      username: globalAccount.username,
      accessToken: globalAccount.accessToken,
    }
  }

  return null
}

/**
 * Build an authenticated clone URL using a stored token.
 */
export function buildAuthenticatedUrl(
  repoUrl: string,
  token: string
): string {
  try {
    const url = new URL(repoUrl)
    url.username = 'x-access-token'
    url.password = token
    return url.toString()
  } catch {
    // For SSH URLs or malformed URLs, return as-is
    return repoUrl
  }
}

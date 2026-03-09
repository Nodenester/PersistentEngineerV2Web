import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || ''
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || ''

interface GitHubTokenResponse {
  access_token: string
  token_type: string
  scope: string
  refresh_token?: string
  expires_in?: number
}

interface GitHubUser {
  id: number
  login: string
  name: string | null
  avatar_url: string
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    if (!code) {
      return NextResponse.redirect(new URL('/settings?error=no_code', request.url))
    }

    // Decode state
    let workspaceId: string | null = null
    if (state) {
      try {
        const decoded = JSON.parse(Buffer.from(state, 'base64url').toString())
        workspaceId = decoded.workspaceId || null
      } catch {
        // ignore malformed state
      }
    }

    // Exchange code for token
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
      }),
    })

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/settings?error=token_exchange_failed', request.url))
    }

    const tokenData: GitHubTokenResponse = await tokenRes.json()

    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL('/settings?error=no_access_token', request.url))
    }

    // Get user info
    const userRes = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })

    if (!userRes.ok) {
      return NextResponse.redirect(new URL('/settings?error=user_fetch_failed', request.url))
    }

    const user: GitHubUser = await userRes.json()

    // Upsert git account
    await prisma.gitAccount.upsert({
      where: {
        provider_providerUserId: {
          provider: 'github',
          providerUserId: String(user.id),
        },
      },
      create: {
        provider: 'github',
        providerUserId: String(user.id),
        username: user.login,
        displayName: user.name,
        avatarUrl: user.avatar_url,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || null,
        scopes: tokenData.scope ? tokenData.scope.split(',') : [],
        expiresAt: tokenData.expires_in
          ? new Date(Date.now() + tokenData.expires_in * 1000)
          : null,
        workspaceId: workspaceId || null,
      },
      update: {
        username: user.login,
        displayName: user.name,
        avatarUrl: user.avatar_url,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || null,
        scopes: tokenData.scope ? tokenData.scope.split(',') : [],
        expiresAt: tokenData.expires_in
          ? new Date(Date.now() + tokenData.expires_in * 1000)
          : null,
        workspaceId: workspaceId || null,
      },
    })

    return NextResponse.redirect(new URL('/settings?github=connected', request.url))
  } catch (err) {
    console.error('[API] GET /auth/github/callback error:', err)
    return NextResponse.redirect(new URL('/settings?error=callback_failed', request.url))
  }
}

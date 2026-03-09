import { NextRequest, NextResponse } from 'next/server'

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || ''
const GITHUB_REDIRECT_URI = process.env.GITHUB_REDIRECT_URI || 'http://localhost:3000/api/auth/github/callback'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const workspaceId = searchParams.get('workspaceId') || ''

    if (!GITHUB_CLIENT_ID) {
      return NextResponse.json(
        { error: 'GitHub OAuth not configured. Set GITHUB_CLIENT_ID in environment.' },
        { status: 500 }
      )
    }

    const state = Buffer.from(JSON.stringify({ workspaceId, ts: Date.now() })).toString('base64url')

    const params = new URLSearchParams({
      client_id: GITHUB_CLIENT_ID,
      redirect_uri: GITHUB_REDIRECT_URI,
      scope: 'repo read:user user:email',
      state,
    })

    const githubAuthUrl = `https://github.com/login/oauth/authorize?${params.toString()}`

    return NextResponse.redirect(githubAuthUrl)
  } catch (err) {
    console.error('[API] GET /auth/github error:', err)
    return NextResponse.json(
      { error: 'Failed to initiate GitHub OAuth' },
      { status: 500 }
    )
  }
}

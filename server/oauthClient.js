const PROVIDER_META = {
  google: {
    label: 'Google (Gmail)',
    envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  },
  facebook: {
    label: 'Facebook',
    envKeys: ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'],
  },
  instagram: {
    label: 'Instagram',
    envKeys: ['INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'],
  },
}

export const SUPPORTED_OAUTH_PROVIDERS = Object.keys(PROVIDER_META)

export function isSupportedOAuthProvider(provider) {
  return SUPPORTED_OAUTH_PROVIDERS.includes(provider)
}

export function getProviderLabel(provider) {
  return PROVIDER_META[provider]?.label || provider
}

export function getProviderEnvKeys(provider) {
  return PROVIDER_META[provider]?.envKeys || []
}

export function getConfiguredOAuthProviders(env = process.env) {
  return {
    google: Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()),
    facebook: Boolean(env.FACEBOOK_APP_ID?.trim() && env.FACEBOOK_APP_SECRET?.trim()),
    instagram: Boolean(env.INSTAGRAM_APP_ID?.trim() && env.INSTAGRAM_APP_SECRET?.trim()),
  }
}

export function buildOAuthAuthUrl(provider, { redirectUri, state }, env = process.env) {
  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID.trim(),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state,
    })
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  }

  if (provider === 'facebook') {
    const params = new URLSearchParams({
      client_id: env.FACEBOOK_APP_ID.trim(),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    })
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`
  }

  if (provider === 'instagram') {
    const params = new URLSearchParams({
      client_id: env.INSTAGRAM_APP_ID.trim(),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'instagram_business_basic',
      state,
    })
    return `https://www.instagram.com/oauth/authorize?${params.toString()}`
  }

  throw new Error(`Unsupported OAuth provider: ${provider}`)
}

async function readJsonSafe(res) {
  return res.json().catch(() => ({}))
}

export async function exchangeOAuthCodeAndFetchProfile(
  provider,
  { code, redirectUri },
  env = process.env
) {
  if (provider === 'google') {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID.trim(),
        client_secret: env.GOOGLE_CLIENT_SECRET.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })
    const tokenData = await readJsonSafe(tokenRes)
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Google token exchange failed.')
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })
    const profile = await readJsonSafe(profileRes)
    if (!profileRes.ok || !profile.sub) {
      throw new Error('Could not fetch Google profile information.')
    }

    return {
      providerId: String(profile.sub),
      fullName: String(profile.name || profile.given_name || profile.email || 'Google Customer').trim(),
      email: String(profile.email || '').trim().toLowerCase(),
      profilePicture: String(profile.picture || ''),
      socialUsername: '',
    }
  }

  if (provider === 'facebook') {
    const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token')
    tokenUrl.searchParams.set('client_id', env.FACEBOOK_APP_ID.trim())
    tokenUrl.searchParams.set('client_secret', env.FACEBOOK_APP_SECRET.trim())
    tokenUrl.searchParams.set('redirect_uri', redirectUri)
    tokenUrl.searchParams.set('code', code)

    const tokenRes = await fetch(tokenUrl.toString())
    const tokenData = await readJsonSafe(tokenRes)
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message || 'Facebook token exchange failed.')
    }

    const profileUrl = new URL('https://graph.facebook.com/me')
    profileUrl.searchParams.set('fields', 'id,name,email,picture.type(large)')
    profileUrl.searchParams.set('access_token', tokenData.access_token)

    const profileRes = await fetch(profileUrl.toString())
    const profile = await readJsonSafe(profileRes)
    if (!profileRes.ok || !profile.id) {
      throw new Error('Could not fetch Facebook profile information.')
    }

    return {
      providerId: String(profile.id),
      fullName: String(profile.name || 'Facebook Customer').trim(),
      email: String(profile.email || '').trim().toLowerCase(),
      profilePicture: String(profile.picture?.data?.url || ''),
      socialUsername: '',
    }
  }

  if (provider === 'instagram') {
    const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.INSTAGRAM_APP_ID.trim(),
        client_secret: env.INSTAGRAM_APP_SECRET.trim(),
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      }),
    })
    const tokenData = await readJsonSafe(tokenRes)
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_message || tokenData.error_description || 'Instagram token exchange failed.'
      )
    }

    const profileUrl = new URL('https://graph.instagram.com/me')
    profileUrl.searchParams.set('fields', 'id,user_id,username,name,profile_picture_url')
    profileUrl.searchParams.set('access_token', tokenData.access_token)

    const profileRes = await fetch(profileUrl.toString())
    const profile = await readJsonSafe(profileRes)
    if (!profileRes.ok || (!profile.id && !profile.user_id)) {
      throw new Error('Could not fetch Instagram profile information.')
    }

    const username = String(profile.username || '').trim()
    return {
      providerId: String(profile.user_id || profile.id),
      fullName: String(profile.name || (username ? `@${username}` : 'Instagram Customer')).trim(),
      email: '',
      profilePicture: String(profile.profile_picture_url || ''),
      socialUsername: username,
    }
  }

  throw new Error(`Unsupported OAuth provider: ${provider}`)
}

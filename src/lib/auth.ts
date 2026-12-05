import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  ResendConfirmationCodeCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { AWS_CONFIG } from './awsConfig'

const TOKENS_KEY = 'health-app:auth-tokens'

export interface AuthTokens {
  idToken: string
  accessToken: string
  refreshToken: string
  expiresAt: number // epoch ms
  email: string
}

function client(): CognitoIdentityProviderClient {
  const region = AWS_CONFIG.userPoolId?.split('_')[0] ?? 'us-east-1'
  return new CognitoIdentityProviderClient({ region })
}

export function getTokens(): AuthTokens | null {
  const raw = localStorage.getItem(TOKENS_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthTokens
  } catch {
    return null
  }
}

function saveTokens(tokens: AuthTokens) {
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
}

export function signOut() {
  localStorage.removeItem(TOKENS_KEY)
}

export async function signUp(email: string, password: string): Promise<void> {
  await client().send(
    new SignUpCommand({
      ClientId: AWS_CONFIG.userPoolClientId!,
      Username: email,
      Password: password,
      UserAttributes: [{ Name: 'email', Value: email }],
    }),
  )
}

export async function resendCode(email: string): Promise<void> {
  await client().send(new ResendConfirmationCodeCommand({ ClientId: AWS_CONFIG.userPoolClientId!, Username: email }))
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  await client().send(
    new ConfirmSignUpCommand({ ClientId: AWS_CONFIG.userPoolClientId!, Username: email, ConfirmationCode: code }),
  )
}

export async function signIn(email: string, password: string): Promise<AuthTokens> {
  const result = await client().send(
    new InitiateAuthCommand({
      ClientId: AWS_CONFIG.userPoolClientId!,
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: { USERNAME: email, PASSWORD: password },
    }),
  )
  const auth = result.AuthenticationResult
  if (!auth?.IdToken || !auth.AccessToken || !auth.RefreshToken) throw new Error('Sign in failed')
  const tokens: AuthTokens = {
    idToken: auth.IdToken,
    accessToken: auth.AccessToken,
    refreshToken: auth.RefreshToken,
    expiresAt: Date.now() + (auth.ExpiresIn ?? 3600) * 1000,
    email,
  }
  saveTokens(tokens)
  return tokens
}

async function refresh(existing: AuthTokens): Promise<AuthTokens | null> {
  try {
    const result = await client().send(
      new InitiateAuthCommand({
        ClientId: AWS_CONFIG.userPoolClientId!,
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        AuthParameters: { REFRESH_TOKEN: existing.refreshToken },
      }),
    )
    const auth = result.AuthenticationResult
    if (!auth?.IdToken || !auth.AccessToken) return null
    const tokens: AuthTokens = {
      idToken: auth.IdToken,
      accessToken: auth.AccessToken,
      refreshToken: existing.refreshToken,
      expiresAt: Date.now() + (auth.ExpiresIn ?? 3600) * 1000,
      email: existing.email,
    }
    saveTokens(tokens)
    return tokens
  } catch {
    signOut()
    return null
  }
}

/** Returns a valid (non-expired) idToken, refreshing first if needed. Null if signed out. */
export async function getValidIdToken(): Promise<string | null> {
  let tokens = getTokens()
  if (!tokens) return null
  if (Date.now() > tokens.expiresAt - 60_000) {
    tokens = await refresh(tokens)
  }
  return tokens?.idToken ?? null
}

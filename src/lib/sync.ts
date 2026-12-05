import { AWS_CONFIG, cloudSyncEnabled } from './awsConfig'
import { getValidIdToken } from './auth'
import { exportAllData, importAllData } from './storage'

let pushTimer: ReturnType<typeof setTimeout> | null = null

async function authedFetch(method: 'GET' | 'PUT', body?: string): Promise<Response | null> {
  if (!cloudSyncEnabled) return null
  const idToken = await getValidIdToken()
  if (!idToken) return null
  return fetch(`${AWS_CONFIG.apiUrl}/data`, {
    method,
    headers: { Authorization: idToken, 'Content-Type': 'application/json' },
    body,
  })
}

/** Pulls the cloud blob and merges it into local storage. Call once right after sign-in. */
export async function pullFromCloud(): Promise<void> {
  try {
    const res = await authedFetch('GET')
    if (!res || !res.ok) return
    const data = await res.json()
    if (data && Object.keys(data).length > 0) {
      importAllData(JSON.stringify(data))
    }
  } catch {
    // Offline or API unreachable — local data stays authoritative.
  }
}

async function pushNow(): Promise<void> {
  try {
    await authedFetch('PUT', exportAllData())
  } catch {
    // Offline or API unreachable — next local write will retry.
  }
}

/** Debounced push — call after any local write. No-ops silently if cloud sync isn't configured or the user isn't signed in. */
export function pushToCloud(): void {
  if (!cloudSyncEnabled) return
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(pushNow, 1500)
}

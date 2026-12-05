export const AWS_CONFIG = {
  apiUrl: import.meta.env.VITE_API_URL as string | undefined,
  userPoolId: import.meta.env.VITE_USER_POOL_ID as string | undefined,
  userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID as string | undefined,
}

export const cloudSyncEnabled = Boolean(AWS_CONFIG.apiUrl && AWS_CONFIG.userPoolId && AWS_CONFIG.userPoolClientId)

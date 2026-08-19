export const normalizeUsername = (username: string) => username.trim().toLowerCase()

export const usernameToInternalEmail = (username: string) => {
  const normalized = normalizeUsername(username)
  if (!normalized || !/^[a-z0-9._-]+$/.test(normalized)) return null
  return `${normalized}@bench.local`
}


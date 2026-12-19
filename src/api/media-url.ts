const REUSE_MS = 50 * 60 * 1000
const seen = new Map<string, { url: string; at: number }>()

export function filePath(url: string) {
  return url.split('?')[0]
}

/** Links are re-signed on every response. Keeping the first one for a file stops players reloading on refetch. */
export function stableUrl(url: string) {
  const known = seen.get(filePath(url))
  if (known && Date.now() - known.at < REUSE_MS) return known.url
  seen.set(filePath(url), { url, at: Date.now() })
  return url
}

export function forgetUrl(url: string) {
  seen.delete(filePath(url))
}

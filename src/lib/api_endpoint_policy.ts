// Shared JSON transport destination policy. No feature or credential ownership.
function httpUrl(value: string, base?: string): URL | null {
  try {
    const url = new URL(value, base);
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

/** Resolve only the existing same-origin proxy or explicitly configured API origin. */
export function resolveApiEndpoint(endpoint: string, browserOrigin: string | undefined, backendBase: string): URL | null {
  const browser = browserOrigin ? httpUrl(browserOrigin) : null;
  const backend = httpUrl(backendBase);
  const base = browser ?? backend;
  if (!base || !endpoint.trim()) return null;
  const destination = httpUrl(endpoint, base.href);
  if (!destination || destination.hash) return null;
  if (destination.origin !== browser?.origin && destination.origin !== backend?.origin) return null;
  return destination;
}

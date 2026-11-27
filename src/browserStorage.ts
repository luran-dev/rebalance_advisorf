// Browser caches are optional; the portfolio's authoritative storage is the server.
export function readBrowserCache(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeBrowserCache(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // A blocked cache must not prevent an API refresh from completing.
  }
}

export function removeBrowserCache(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Server-backed sessions do not require access to the legacy cache.
  }
}

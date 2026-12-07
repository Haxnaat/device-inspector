/**
 * Guarded access to browser globals. Nothing here runs at import time, and
 * every accessor tolerates missing or throwing APIs.
 */

type AnyGlobal = typeof globalThis & {
  window?: Window;
  document?: Document;
  navigator?: Navigator;
};

const g = (): AnyGlobal => globalThis as AnyGlobal;

export function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

/** True in a browser main thread (a `window` with a `document`). */
export function isBrowser(): boolean {
  return safe(() => typeof g().window !== 'undefined' && typeof g().document !== 'undefined', false);
}

export function getWindow(): Window | null {
  return safe(() => (isBrowser() ? (g().window ?? null) : null), null);
}

export function getNavigator(): Navigator | null {
  return safe(() => (typeof g().navigator === 'object' && g().navigator ? (g().navigator ?? null) : null), null);
}

/** Server runtimes expose `navigator.userAgent` too (`Node.js/22`, `Deno/2`, `Bun/1`). */
const SERVER_RUNTIME_UA = /^(?:Node\.js|Deno|Bun|Cloudflare-Workers)\b/i;

/** The current runtime's User-Agent, or `null` outside browsers and web workers. */
export function getUserAgent(): string | null {
  const nav = getNavigator();
  const ua = safe(() => nav?.userAgent, undefined);
  if (typeof ua !== 'string' || SERVER_RUNTIME_UA.test(ua)) return null;
  return ua;
}

export function getMaxTouchPoints(): number | null {
  if (!isBrowser()) return null;
  return safe(() => {
    const points = getNavigator()?.maxTouchPoints;
    return typeof points === 'number' ? points : null;
  }, null);
}

export function matchMedia(query: string): boolean | null {
  const win = getWindow();
  return safe(() => (typeof win?.matchMedia === 'function' ? win.matchMedia(query).matches : null), null);
}

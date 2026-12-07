import { deepFreeze, LRUCache } from '../core/cache';
import type { CpuArchitecture } from '../types';
import { parseBot, type ParsedBot } from './bot.parser';
import { parseBrowser, type ParsedBrowser } from './browser.parser';
import { parseDevice, type ParsedDevice } from './device.parser';
import { parseOS, type ParsedOS } from './os.parser';

/** Raw, UA-only parse result consumed by the classifier. */
export interface ParsedUserAgent {
  readonly ua: string;
  readonly bot: ParsedBot | null;
  readonly browser: ParsedBrowser;
  readonly os: ParsedOS;
  readonly device: ParsedDevice;
  readonly cpu: CpuArchitecture | null;
  /** UA contains a `Mobile`/`Mobi` token. */
  readonly mobileToken: boolean;
  /** UA contains an explicit `Tablet` token (Firefox for Android). */
  readonly tabletToken: boolean;
}

/**
 * Real User-Agents are well under this length. Longer input is truncated so
 * pathological strings cannot slow the regex rules down.
 */
export const MAX_UA_LENGTH = 1024;
const CACHE_SIZE = 100;

const cache = /* @__PURE__ */ new LRUCache<string, ParsedUserAgent>(CACHE_SIZE);

function parseCpu(ua: string): CpuArchitecture | null {
  if (/\b(?:x86_64|x64|Win64|WOW64|amd64)\b/i.test(ua)) return 'x64';
  if (/\b(?:aarch64|arm64)\b/i.test(ua)) return 'arm64';
  if (/\b(?:armv\d+\w*|arm)\b/i.test(ua)) return 'arm';
  if (/\b(?:i[3-6]86|x86)\b/i.test(ua)) return 'x86';
  return null;
}

function parse(ua: string): ParsedUserAgent {
  const bot = parseBot(ua);
  const os = parseOS(ua);
  return {
    ua,
    bot,
    os,
    browser: parseBrowser(ua, os.name),
    device: parseDevice(ua),
    cpu: parseCpu(ua),
    mobileToken: /\bMobi(?:le)?\b|\bMobile Safari\//.test(ua),
    tabletToken: /\bTablet\b/i.test(ua),
  };
}

/** Parses (and memoises) a User-Agent string. The result is deeply frozen. */
export function parseUserAgentRaw(input: string | null | undefined): ParsedUserAgent {
  const ua = typeof input === 'string' ? input.trim().slice(0, MAX_UA_LENGTH) : '';
  const cached = cache.get(ua);
  if (cached) return cached;
  const result = deepFreeze(parse(ua));
  cache.set(ua, result);
  return result;
}

export function clearParserCache(): void {
  cache.clear();
}

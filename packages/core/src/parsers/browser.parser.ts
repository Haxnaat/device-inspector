import { normalizeVersion } from '../core/normalizer';
import type { BrowserEngine } from '../types';

export interface ParsedBrowser {
  readonly name: string | null;
  readonly version: string | null;
  readonly engine: BrowserEngine | null;
}

interface BrowserRule {
  readonly name: string;
  /** First capture group, when present, is the version. */
  readonly pattern: RegExp;
  /** Engine fixed by the browser, regardless of platform heuristics. */
  readonly engine?: BrowserEngine;
}

/**
 * Order matters: browsers built on Chromium or WebKit also carry `Chrome/` and
 * `Safari/` tokens, so more specific products must be matched first.
 */
const BROWSER_RULES: readonly BrowserRule[] = [
  // Legacy EdgeHTML Edge, then Chromium Edge on desktop / Android / iOS.
  { name: 'Edge', pattern: /\bEdge\/([\d.]+)/, engine: 'EdgeHTML' },
  { name: 'Edge', pattern: /\bEdg(?:A|iOS)?\/([\d.]+)/ },

  { name: 'Opera Mini', pattern: /\bOpera Mini\/([\d.]+)/, engine: 'Presto' },
  { name: 'Opera', pattern: /\b(?:OPR|OPiOS|OPT)\/([\d.]+)/ },
  { name: 'Opera', pattern: /\bOpera\b.*?\bVersion\/([\d.]+)/, engine: 'Presto' },
  { name: 'Opera', pattern: /\bOpera[ /]([\d.]+)/, engine: 'Presto' },

  // Quest UAs also carry a SamsungBrowser token.
  { name: 'Oculus Browser', pattern: /\bOculusBrowser\/([\d.]+)/ },
  { name: 'Samsung Internet', pattern: /\bSamsungBrowser\/([\d.]+)/ },
  { name: 'Yandex Browser', pattern: /\bYa(?:Browser|SearchBrowser)\/([\d.]+)/ },
  { name: 'Vivaldi', pattern: /\bVivaldi\/([\d.]+)/ },
  { name: 'Brave', pattern: /\bBrave(?:\/([\d.]+))?\b/ },
  { name: 'DuckDuckGo', pattern: /\b(?:DuckDuckGo|Ddg)\/([\d.]+)/ },
  { name: 'UC Browser', pattern: /\bUC ?Browser\/([\d.]+)/ },
  { name: 'MIUI Browser', pattern: /\bMiuiBrowser\/([\d.]+)/ },
  { name: 'Huawei Browser', pattern: /\bHuaweiBrowser\/([\d.]+)/ },
  { name: 'Amazon Silk', pattern: /\bSilk\/([\d.]+)/ },
  { name: 'Whale', pattern: /\bWhale\/([\d.]+)/ },
  { name: 'QQ Browser', pattern: /\bM?QQBrowser\/([\d.]+)/ },
  { name: 'Coc Coc', pattern: /\bcoc_coc_browser\/([\d.]+)/ },

  // In-app browsers
  { name: 'Facebook', pattern: /\bFBAV\/([\d.]+)|\bFB(?:AN|_IAB)\// },
  { name: 'Instagram', pattern: /\bInstagram ([\d.]+)/ },
  { name: 'Snapchat', pattern: /\bSnapchat\/([\d.]+)/ },
  { name: 'TikTok', pattern: /\b(?:musical_ly|BytedanceWebview|TikTok)[_/ ]([\d.]+)?/ },
  { name: 'LinkedIn', pattern: /\bLinkedInApp\/?([\d.]+)?/ },
  { name: 'Google App', pattern: /\bGSA\/([\d.]+)/ },

  // iOS wrappers around WebKit
  { name: 'Firefox', pattern: /\bFxiOS\/([\d.]+)/ },
  { name: 'Chrome', pattern: /\bCriOS\/([\d.]+)/ },

  { name: 'Chrome Headless', pattern: /\bHeadlessChrome\/([\d.]+)/ },
  // Android System WebView marks itself with "; wv)".
  { name: 'Chrome WebView', pattern: /; wv\).*?\bChrome\/([\d.]+)/ },
  { name: 'Chromium', pattern: /\bChromium\/([\d.]+)/ },
  { name: 'Chrome', pattern: /\bChrome\/([\d.]+)/ },

  { name: 'Firefox', pattern: /\b(?:Firefox|FxQuantum)\/([\d.]+)/, engine: 'Gecko' },
  { name: 'Internet Explorer', pattern: /\bMSIE ([\d.]+)/, engine: 'Trident' },
  { name: 'Internet Explorer', pattern: /\bTrident\/.*?\brv:([\d.]+)/, engine: 'Trident' },

  { name: 'BlackBerry Browser', pattern: /\b(?:BB10|BlackBerry)\b.*?\bVersion\/([\d.]+)/, engine: 'WebKit' },
  { name: 'Android Browser', pattern: /\bAndroid\b.*?\bVersion\/([\d.]+).*?Safari\//, engine: 'WebKit' },
  { name: 'Safari', pattern: /\bVersion\/([\d.]+).*?\bSafari\//, engine: 'WebKit' },
];

export function parseBrowserName(ua: string): { name: string | null; version: string | null; engine: BrowserEngine | null } {
  for (const rule of BROWSER_RULES) {
    const m = rule.pattern.exec(ua);
    if (m) return { name: rule.name, version: normalizeVersion(m[1]), engine: rule.engine ?? null };
  }
  return { name: null, version: null, engine: null };
}

/**
 * Determines the rendering engine. On iOS and iPadOS every browser uses
 * WebKit, so the platform wins over the browser brand.
 */
export function detectEngine(ua: string, fixed: BrowserEngine | null, osName: string | null): BrowserEngine | null {
  if (osName === 'iOS' || osName === 'iPadOS') return /AppleWebKit\//.test(ua) ? 'WebKit' : fixed;
  if (fixed) return fixed;
  if (/\bTrident\//.test(ua)) return 'Trident';
  if (/\bPresto\//.test(ua)) return 'Presto';
  const chrome = /\b(?:Chrome|Chromium|CriOS|HeadlessChrome)\/(\d+)/.exec(ua);
  if (chrome && /AppleWebKit\//.test(ua)) return Number(chrome[1]) >= 28 ? 'Blink' : 'WebKit';
  if (/AppleWebKit\//.test(ua)) return 'WebKit';
  if (/\bGecko\/\d/.test(ua) || /\brv:[\d.]+\) Gecko\//.test(ua)) return 'Gecko';
  return null;
}

export function parseBrowser(ua: string, osName: string | null): ParsedBrowser {
  const { name, version, engine } = parseBrowserName(ua);
  return { name, version, engine: detectEngine(ua, engine, osName) };
}

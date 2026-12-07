/** `"17_5_1"` -> `"17.5.1"`, trims stray separators. */
export function normalizeVersion(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.replace(/_/g, '.').replace(/^\.+|\.+$/g, '').trim();
  return /^\d/.test(v) ? v : null;
}

/** `"14.0.0"` -> `"14"`, `"14.5.0"` -> `"14.5"`. */
export function trimZeroSegments(version: string | null): string | null {
  if (!version) return null;
  const parts = version.split('.');
  while (parts.length > 1 && /^0+$/.test(parts[parts.length - 1] ?? '')) parts.pop();
  return parts.join('.');
}

export function majorOf(version: string | null): number | null {
  if (!version) return null;
  const major = Number.parseInt(version, 10);
  return Number.isFinite(major) ? major : null;
}

/** Strips surrounding quotes from a structured-header string: `"\"Android\""` -> `"Android"`. */
export function unquote(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  const unq = trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 ? trimmed.slice(1, -1) : trimmed;
  return unq;
}

const PLATFORM_NAMES: Readonly<Record<string, string>> = {
  windows: 'Windows',
  macos: 'macOS',
  'mac os x': 'macOS',
  linux: 'Linux',
  android: 'Android',
  'chrome os': 'ChromeOS',
  chromeos: 'ChromeOS',
  'chromium os': 'ChromeOS',
  ios: 'iOS',
  ipados: 'iPadOS',
  fuchsia: 'Fuchsia',
};

/** Maps a Client Hints platform (`"Chrome OS"`, `"macOS"`) to the library's OS naming. */
export function normalizePlatform(platform: string | null): string | null {
  if (!platform) return null;
  const key = platform.trim().toLowerCase();
  if (!key || key === 'unknown') return null;
  return PLATFORM_NAMES[key] ?? platform.trim();
}

/**
 * Windows `platformVersion` from Client Hints: 13+ is Windows 11, 1-12 is
 * Windows 10, and `0.x` identifies Windows 7/8/8.1.
 * https://learn.microsoft.com/microsoft-edge/web-platform/how-to-detect-win11
 */
export function windowsVersionFromHints(platformVersion: string): string | null {
  const major = majorOf(platformVersion);
  if (major === null) return null;
  if (major >= 13) return '11';
  if (major > 0) return '10';
  const minor = Number.parseInt(platformVersion.split('.')[1] ?? '', 10);
  if (minor === 1) return '7';
  if (minor === 2) return '8';
  if (minor === 3) return '8.1';
  return null;
}

/** GREASE brands such as `"Not_A Brand"` or `"Not)A;Brand"` carry no information. */
export function isGreaseBrand(brand: string): boolean {
  return /not[^a-z]*a[^a-z]*brand/i.test(brand);
}

const BRAND_NAMES: Readonly<Record<string, string>> = {
  'google chrome': 'Chrome',
  'microsoft edge': 'Edge',
  opera: 'Opera',
  'opera gx': 'Opera GX',
  brave: 'Brave',
  'samsung internet': 'Samsung Internet',
  yandex: 'Yandex Browser',
  yabrowser: 'Yandex Browser',
  vivaldi: 'Vivaldi',
  duckduckgo: 'DuckDuckGo',
  'android webview': 'Chrome WebView',
  'huawei browser': 'Huawei Browser',
  chromium: 'Chromium',
};

export function normalizeBrand(brand: string): string {
  return BRAND_NAMES[brand.trim().toLowerCase()] ?? brand.trim();
}

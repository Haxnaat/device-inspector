import { getNavigator, safe } from '../adapters/browser';
import { unquote } from '../core/normalizer';
import type { ClientHintBrand, ClientHintsData } from '../types';

/** Subset of the `NavigatorUAData` interface (not yet in TypeScript's DOM lib). */
interface NavigatorUAData {
  readonly brands?: readonly { brand: string; version: string }[];
  readonly mobile?: boolean;
  readonly platform?: string;
  getHighEntropyValues?(hints: string[]): Promise<Record<string, unknown>>;
}

export const HIGH_ENTROPY_HINTS = [
  'architecture',
  'bitness',
  'model',
  'platformVersion',
  'fullVersionList',
  'formFactors',
] as const;

/**
 * Client Hints request headers a server can opt into with `Accept-CH`.
 * Low-entropy hints (`Sec-CH-UA`, `-Mobile`, `-Platform`) are sent by default.
 */
export const CLIENT_HINTS_HEADERS = [
  'Sec-CH-UA-Platform-Version',
  'Sec-CH-UA-Model',
  'Sec-CH-UA-Full-Version-List',
  'Sec-CH-UA-Arch',
  'Sec-CH-UA-Bitness',
  'Sec-CH-UA-Form-Factors',
] as const;

/** Ready-made value for an `Accept-CH` response header. */
export const ACCEPT_CH = /* @__PURE__ */ CLIENT_HINTS_HEADERS.join(', ');

function getUAData(): NavigatorUAData | null {
  const nav = getNavigator() as (Navigator & { userAgentData?: NavigatorUAData }) | null;
  return safe(() => (nav?.userAgentData && typeof nav.userAgentData === 'object' ? nav.userAgentData : null), null);
}

function toBrands(value: unknown): ClientHintBrand[] | null {
  if (!Array.isArray(value)) return null;
  const brands = value
    .filter((b): b is { brand: unknown; version: unknown } => !!b && typeof b === 'object')
    .filter((b) => typeof b.brand === 'string')
    .map((b) => ({ brand: String(b.brand), version: typeof b.version === 'string' ? b.version : '' }));
  return brands.length ? brands : null;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function isClientHintsAvailable(): boolean {
  return getUAData() !== null;
}

/** Low-entropy hints, readable synchronously without permission prompts. */
export function readLowEntropyHints(): ClientHintsData | null {
  const data = getUAData();
  if (!data) return null;
  return safe(
    () => ({
      brands: toBrands(data.brands),
      fullVersionList: null,
      mobile: typeof data.mobile === 'boolean' ? data.mobile : null,
      platform: str(data.platform),
      platformVersion: null,
      model: null,
      architecture: null,
      bitness: null,
      formFactors: null,
      highEntropy: false,
    }),
    null,
  );
}

/**
 * Requests high-entropy hints. Resolves to the low-entropy data (or `null`)
 * when the API is missing, rejects, is blocked by Permissions-Policy, or
 * exceeds `timeout` ms.
 */
export async function readHighEntropyHints(timeout = 1000): Promise<ClientHintsData | null> {
  const low = readLowEntropyHints();
  const data = getUAData();
  if (!low || !data || typeof data.getHighEntropyValues !== 'function') return low;

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const request = data.getHighEntropyValues([...HIGH_ENTROPY_HINTS]);
    const timedOut = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeout);
    });
    const values = await Promise.race([request, timedOut]);
    if (!values || typeof values !== 'object') return low;

    const formFactors = Array.isArray(values['formFactors'])
      ? values['formFactors'].filter((f): f is string => typeof f === 'string')
      : null;
    return {
      brands: toBrands(values['brands']) ?? low.brands,
      fullVersionList: toBrands(values['fullVersionList']),
      mobile: typeof values['mobile'] === 'boolean' ? values['mobile'] : low.mobile,
      platform: str(values['platform']) ?? low.platform,
      platformVersion: str(values['platformVersion']),
      model: str(values['model']),
      architecture: str(values['architecture']),
      bitness: str(values['bitness']),
      formFactors: formFactors?.length ? formFactors : null,
      highEntropy: true,
    };
  } catch {
    return low;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Parses a structured brand list: `"Chromium";v="131", "Google Chrome";v="131"`. */
export function parseBrandHeader(value: string | null): ClientHintBrand[] | null {
  if (!value) return null;
  const brands: ClientHintBrand[] = [];
  const re = /"((?:[^"\\]|\\.)*)"\s*;\s*v\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  let guard = 0;
  while ((m = re.exec(value)) && guard++ < 32) {
    brands.push({ brand: (m[1] ?? '').replace(/\\(.)/g, '$1'), version: m[2] ?? '' });
  }
  return brands.length ? brands : null;
}

function parseBooleanHeader(value: string | null): boolean | null {
  const v = value?.trim();
  if (v === '?1') return true;
  if (v === '?0') return false;
  return null;
}

function parseStringListHeader(value: string | null): string[] | null {
  if (!value) return null;
  const items = value
    .split(',')
    .map((s) => unquote(s) ?? '')
    .filter(Boolean);
  return items.length ? items : null;
}

/** Builds Client Hints data from `Sec-CH-UA-*` request headers. */
export function hintsFromHeaders(get: (name: string) => string | null): ClientHintsData | null {
  const brands = parseBrandHeader(get('sec-ch-ua'));
  const mobile = parseBooleanHeader(get('sec-ch-ua-mobile'));
  const platform = str(unquote(get('sec-ch-ua-platform')));
  if (!brands && mobile === null && !platform) return null;

  const platformVersion = str(unquote(get('sec-ch-ua-platform-version')));
  const model = str(unquote(get('sec-ch-ua-model')));
  const fullVersionList = parseBrandHeader(get('sec-ch-ua-full-version-list'));
  const architecture = str(unquote(get('sec-ch-ua-arch')));
  const bitness = str(unquote(get('sec-ch-ua-bitness')));
  const formFactors = parseStringListHeader(get('sec-ch-ua-form-factors'));

  return {
    brands,
    fullVersionList,
    mobile,
    platform,
    platformVersion,
    model,
    architecture,
    bitness,
    formFactors,
    highEntropy: !!(platformVersion || model || fullVersionList || architecture || bitness || formFactors),
  };
}

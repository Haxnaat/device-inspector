import type { ParsedDevice } from '../parsers/device.parser';
import type { ParsedUserAgent } from '../parsers/user-agent.parser';
import type { ClientHintsData, DetectionSource, DetectionStatus, DeviceType } from '../types';

export interface Signals {
  /** `navigator.maxTouchPoints`, or `null` when unknown (e.g. on the server). */
  readonly maxTouchPoints: number | null;
}

export interface Classification {
  readonly type: DeviceType;
  readonly status: DetectionStatus;
  readonly source: DetectionSource | null;
  /** iPadOS presenting a desktop (Macintosh) User-Agent. */
  readonly ipadDesktopMode: boolean;
}

const DESKTOP_OS = /* @__PURE__ */ new Set(['Windows', 'macOS', 'Linux', 'ChromeOS', 'FreeBSD', 'OpenBSD', 'NetBSD', 'Solaris']);
const MOBILE_OS = /* @__PURE__ */ new Set(['iOS', 'Windows Phone', 'KaiOS', 'Symbian', 'BlackBerry OS']);
const EXPLICIT_TYPES = /* @__PURE__ */ new Set<DeviceType>(['tv', 'console', 'xr', 'wearable']);

const FORM_FACTORS: Readonly<Record<string, DeviceType>> = {
  mobile: 'mobile',
  tablet: 'tablet',
  desktop: 'desktop',
  xr: 'xr',
  watch: 'wearable',
};

const result = (type: DeviceType, status: DetectionStatus, source: DetectionSource | null, ipadDesktopMode = false): Classification => ({
  type,
  status,
  source,
  ipadDesktopMode,
});

/**
 * Decides the device category. Screen size is deliberately never used:
 * a 1024px viewport can be a phone in landscape, a tablet or a small laptop.
 *
 * Precedence: bot > explicit device tokens (TV, console, XR, wearable) >
 * Client Hints form factor > explicit phone/tablet tokens > OS heuristics.
 */
export function classify(
  parsed: ParsedUserAgent,
  device: ParsedDevice,
  osName: string | null,
  hints: ClientHintsData | null,
  signals: Signals,
): Classification {
  if (parsed.bot) return result('bot', 'detected', 'user-agent');

  const deviceType = device.type;
  if (deviceType && EXPLICIT_TYPES.has(deviceType)) return result(deviceType, 'detected', 'user-agent');

  for (const factor of hints?.formFactors ?? []) {
    const type = FORM_FACTORS[factor.toLowerCase()];
    if (type) return result(type, 'detected', 'client-hints');
  }

  if (deviceType) return result(deviceType, 'detected', 'user-agent');

  if (osName === 'Android' || osName === 'HarmonyOS') {
    if (parsed.tabletToken) return result('tablet', 'detected', 'user-agent');
    if (parsed.mobileToken) return result('mobile', 'detected', 'user-agent');
    if (hints?.mobile === true) return result('mobile', 'detected', 'client-hints');
    // Chrome omits "Mobile" on Android tablets; desktop-mode phones look the same.
    return result('tablet', 'inferred', hints?.mobile === false ? 'client-hints' : 'user-agent');
  }

  if (hints?.mobile === true) return result('mobile', 'detected', 'client-hints');

  if (osName === 'macOS' && device.vendor === 'Apple') {
    // Chromium on macOS exposes Client Hints; iPadOS browsers (all WebKit) do not.
    if (hints?.platform?.toLowerCase() === 'macos') return result('desktop', 'detected', 'client-hints');
    // `Chrome/` and `Firefox/` tokens come from Blink and Gecko builds; iPad
    // browsers use WebKit and identify as CriOS / FxiOS instead.
    if (/\b(?:Chrome|Firefox)\//.test(parsed.ua)) return result('desktop', 'detected', 'user-agent');
    if (signals.maxTouchPoints !== null) {
      // iPadOS 13+ requests desktop sites with a Macintosh UA. Macs report 0 touch points.
      return signals.maxTouchPoints > 1
        ? result('tablet', 'inferred', 'browser-api', true)
        : result('desktop', 'detected', 'browser-api');
    }
    return result('desktop', 'inferred', 'user-agent');
  }

  if (osName && DESKTOP_OS.has(osName)) return result('desktop', 'detected', 'user-agent');
  if (osName && MOBILE_OS.has(osName)) return result('mobile', 'detected', 'user-agent');
  if (parsed.mobileToken) return result('mobile', 'inferred', 'user-agent');

  return result('unknown', 'unknown', null);
}

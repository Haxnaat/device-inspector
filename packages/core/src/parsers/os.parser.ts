import { normalizeVersion } from '../core/normalizer';

export interface ParsedOS {
  readonly name: string | null;
  readonly version: string | null;
  /** True when the version was reconstructed from indirect evidence. */
  readonly versionInferred: boolean;
}

const UNKNOWN_OS: ParsedOS = { name: null, version: null, versionInferred: false };

const WINDOWS_NT_VERSIONS: Readonly<Record<string, string | null>> = {
  // Windows 10 and 11 both report NT 10.0, so the UA alone cannot tell them apart.
  '10.0': null,
  '6.4': '10',
  '6.3': '8.1',
  '6.2': '8',
  '6.1': '7',
  '6.0': 'Vista',
  '5.2': 'XP',
  '5.1': 'XP',
  '5.01': '2000',
  '5.0': '2000',
};

/** Safari 26+ freezes the iOS version in the UA at 18.6 and macOS at 10.15.7. */
const FROZEN_IOS_VERSION = '18.6';
const FROZEN_MACOS_VERSIONS = /* @__PURE__ */ new Set(['10.15.7', '10.15']);

type OSRule = (ua: string) => ParsedOS | null;

const simple =
  (pattern: RegExp, name: string): OSRule =>
  (ua) => {
    const m = pattern.exec(ua);
    return m ? { name, version: normalizeVersion(m[1]), versionInferred: false } : null;
  };

const OS_RULES: readonly OSRule[] = [
  simple(/Windows Phone(?: OS)?[ /]([\d.]+)/i, 'Windows Phone'),
  simple(/\bHarmonyOS(?:[ /;]+([\d.]+))?/i, 'HarmonyOS'),
  simple(/\bOpenHarmony(?:[ /]([\d.]+))?/i, 'OpenHarmony'),
  simple(/\bKAIOS\/([\d.]+)/i, 'KaiOS'),
  simple(/\b(?:Tizen)[ /]?([\d.]+)?/i, 'Tizen'),
  simple(/\b(?:Web0S|webOS|hpwOS)(?:[ /]([\d.]+))?/i, 'webOS'),
  simple(/\bCrKey\/([\d.]+)/, 'Cast OS'),
  (ua) => {
    if (!/\b(?:Apple ?TV|tvOS)(?![a-z])/i.test(ua)) return null;
    const version = /\btvOS[ /]([\d.]+)/i.exec(ua)?.[1] ?? /\bOS ([\d_]+) like Mac OS X/.exec(ua)?.[1];
    return { name: 'tvOS', version: normalizeVersion(version), versionInferred: false };
  },
  simple(/\b(?:watchOS|Watch ?OS)[ /,]*([\d._]+)?/i, 'watchOS'),

  // iOS / iPadOS
  (ua) => {
    const m = /\b(iPhone|iPod|iPad)\b.*?\bOS ([\d_]+)/.exec(ua) ?? /\b(iPhone|iPod|iPad)\b/.exec(ua);
    if (!m) return null;
    let version = normalizeVersion(m[2]);
    let versionInferred = false;
    if (version === FROZEN_IOS_VERSION) {
      const safari = /\bVersion\/(\d+(?:\.\d+)*)/.exec(ua)?.[1];
      if (safari && Number.parseInt(safari, 10) >= 26) {
        version = safari;
        versionInferred = true;
      }
    }
    const major = version ? Number.parseInt(version, 10) : 0;
    const name = m[1] === 'iPad' && (version === null || major >= 13) ? 'iPadOS' : 'iOS';
    return { name, version, versionInferred };
  },

  // Android must come before Linux. Chrome's reduced UA reports "Android 10; K".
  (ua) => {
    const m = /\bAndroid(?:[ /-]([\d.]+))?/i.exec(ua);
    if (!m) return null;
    const reduced = /\bAndroid 10; K\)/.test(ua);
    return { name: 'Android', version: reduced ? null : normalizeVersion(m[1]), versionInferred: false };
  },

  simple(/\bCrOS [\w]+ ([\d.]+)/, 'ChromeOS'),
  simple(/\bCrOS\b/, 'ChromeOS'),

  (ua) => {
    const m = /\bWindows NT ([\d.]+)/.exec(ua);
    if (m?.[1]) {
      const version = m[1] in WINDOWS_NT_VERSIONS ? (WINDOWS_NT_VERSIONS[m[1]] ?? null) : null;
      return { name: 'Windows', version, versionInferred: false };
    }
    if (/\bWindows (?:98|95|ME)\b|\bWin(?:98|95|9x)\b/.test(ua)) return { name: 'Windows', version: null, versionInferred: false };
    if (/\bWindows\b|\bWin(?:32|64)\b/.test(ua)) return { name: 'Windows', version: null, versionInferred: false };
    return null;
  },

  (ua) => {
    const m = /\bMac OS X ?([\d_.]+)?/.exec(ua);
    if (m) {
      const version = normalizeVersion(m[1]);
      return {
        name: 'macOS',
        version: version && FROZEN_MACOS_VERSIONS.has(version) ? null : version,
        versionInferred: false,
      };
    }
    return /\bMacintosh\b|\bMac_PowerPC\b/.test(ua) ? { name: 'macOS', version: null, versionInferred: false } : null;
  },

  simple(/\b(?:BlackBerry|BB10)\b(?:.*?Version\/([\d.]+))?/, 'BlackBerry OS'),
  simple(/\b(?:Symbian(?:OS)?|SymbOS)\/?([\d.]+)?/i, 'Symbian'),
  simple(/\bRoku\/DVP-([\d.]+)/, 'Roku OS'),
  simple(/\bFreeBSD\b/, 'FreeBSD'),
  simple(/\bOpenBSD\b/, 'OpenBSD'),
  simple(/\bNetBSD\b/, 'NetBSD'),
  simple(/\bSunOS\b/, 'Solaris'),
  simple(/\bFuchsia\b/, 'Fuchsia'),
  simple(/\b(?:Linux|X11)\b/, 'Linux'),
];

export function parseOS(ua: string): ParsedOS {
  for (const rule of OS_RULES) {
    const result = rule(ua);
    if (result) return result;
  }
  return UNKNOWN_OS;
}

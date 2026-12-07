import { parseModelCode, type ParsedDevice } from '../parsers/device.parser';
import { parseUserAgentRaw, type ParsedUserAgent } from '../parsers/user-agent.parser';
import type {
  BotInfo,
  BrowserInfo,
  ClientHintBrand,
  ClientHintsData,
  ClientHintsLevel,
  Confidence,
  CpuArchitecture,
  CpuInfo,
  DetectionSource,
  DetectionStatus,
  DeviceDetails,
  DeviceInfo,
  OSInfo,
} from '../types';
import { classify, type Signals } from './classifier';
import {
  isGreaseBrand,
  majorOf,
  normalizeBrand,
  normalizePlatform,
  trimZeroSegments,
  windowsVersionFromHints,
} from './normalizer';

/** Everything in `DeviceInfo` that does not depend on live browser APIs. */
export type Identity = Omit<DeviceInfo, 'screen' | 'capabilities' | 'detection'> & {
  readonly sources: readonly DetectionSource[];
  readonly confidence: Confidence;
  readonly clientHints: ClientHintsLevel;
};

export interface IdentityInput {
  /** `null` when no User-Agent is available at all. */
  readonly userAgent: string | null;
  readonly hints: ClientHintsData | null;
  readonly signals: Signals;
  readonly fromRequest: boolean;
}

const NO_SIGNALS: Signals = { maxTouchPoints: null };

function pickBrand(list: readonly ClientHintBrand[] | null | undefined): ClientHintBrand | null {
  if (!list) return null;
  const real = list.filter((b) => !isGreaseBrand(b.brand));
  return real.find((b) => normalizeBrand(b.brand) !== 'Chromium') ?? real[0] ?? null;
}

function missingStatus(anyInput: boolean): DetectionStatus {
  return anyInput ? 'unknown' : 'unavailable';
}

function buildBrowser(parsed: ParsedUserAgent, hints: ClientHintsData | null, anyInput: boolean): BrowserInfo {
  const ua = parsed.browser;
  let name = ua.name;
  let version = ua.version;
  let source: DetectionSource | null = ua.name ? 'user-agent' : null;

  const brand = pickBrand(hints?.fullVersionList ?? hints?.brands);
  if (brand) {
    const hintName = normalizeBrand(brand.brand);
    const hintVersion = brand.version || null;
    const uaIsGeneric = !ua.name || ua.name === 'Chrome' || ua.name === 'Chromium';
    if (hintName === ua.name) {
      // The full version list beats the reduced UA ("131.0.0.0").
      if (hints?.fullVersionList && hintVersion) {
        version = hintVersion;
        source = 'client-hints';
      }
    } else if (uaIsGeneric && (hintName !== 'Chromium' || !ua.name)) {
      name = hintName;
      version = hintVersion;
      source = 'client-hints';
    }
  }

  const chromiumHints = !!hints?.brands?.some((b) => normalizeBrand(b.brand) === 'Chromium');
  const engine = ua.engine ?? (chromiumHints ? 'Blink' : null);

  return {
    name,
    version,
    majorVersion: majorOf(version),
    engine,
    status: name ? 'detected' : missingStatus(anyInput),
    source,
  };
}

function buildOS(parsed: ParsedUserAgent, hints: ClientHintsData | null, anyInput: boolean): OSInfo {
  const ua = parsed.os;
  const hintName = normalizePlatform(hints?.platform ?? null);
  let name = ua.name;
  let version = ua.version;
  let source: DetectionSource | null = ua.name ? 'user-agent' : null;
  let inferred = ua.versionInferred;

  // Desktop-mode Android reports "X11; Linux"; the platform hint is not spoofed.
  if (hintName && (!ua.name || ua.name === hintName || ua.name === 'Linux')) {
    if (name !== hintName) {
      name = hintName;
      version = null;
      inferred = false;
      source = 'client-hints';
    }
    const pv = hints?.platformVersion;
    if (pv) {
      const hinted = hintName === 'Windows' ? windowsVersionFromHints(pv) : hintName === 'Linux' ? null : trimZeroSegments(pv);
      if (hinted) {
        version = hinted;
        inferred = false;
        source = 'client-hints';
      }
    }
  }

  return {
    name,
    version,
    status: !name ? missingStatus(anyInput) : inferred ? 'inferred' : 'detected',
    source,
  };
}

function mergeDevice(parsed: ParsedUserAgent, hints: ClientHintsData | null): { device: ParsedDevice; fromHints: boolean } {
  const model = hints?.model;
  if (!model || parsed.bot) return { device: parsed.device, fromHints: false };
  const hinted = parseModelCode(model);
  if (parsed.device.modelCode === hinted.modelCode) return { device: parsed.device, fromHints: false };
  return {
    device: {
      type: parsed.device.type ?? hinted.type,
      vendor: hinted.vendor ?? parsed.device.vendor,
      model: hinted.model,
      modelCode: hinted.modelCode,
      inferred: hinted.inferred,
    },
    fromHints: true,
  };
}

function cpuFromHints(hints: ClientHintsData | null): CpuArchitecture | null {
  const arch = hints?.architecture?.toLowerCase();
  const bits = hints?.bitness;
  if (arch === 'arm') return bits === '64' ? 'arm64' : bits === '32' ? 'arm' : null;
  if (arch === 'x86') return bits === '64' ? 'x64' : bits === '32' ? 'x86' : null;
  return null;
}

function buildCpu(parsed: ParsedUserAgent, hints: ClientHintsData | null, anyInput: boolean): CpuInfo {
  const hinted = cpuFromHints(hints);
  if (hinted) return { architecture: hinted, status: 'detected', source: 'client-hints' };
  if (parsed.cpu) return { architecture: parsed.cpu, status: 'detected', source: 'user-agent' };
  return { architecture: null, status: missingStatus(anyInput), source: null };
}

function confidenceOf(device: DeviceDetails, browser: BrowserInfo, os: OSInfo, bot: BotInfo): Confidence {
  if (device.type === 'bot') return bot.category === 'crawler' ? 'medium' : 'high';
  if (device.type === 'unknown' || (!browser.name && !os.name)) return 'low';
  if (device.status !== 'detected' || browser.status !== 'detected' || os.status !== 'detected') return 'medium';
  return 'high';
}

export function buildIdentity({ userAgent, hints, signals, fromRequest }: IdentityInput): Identity {
  const parsed = parseUserAgentRaw(userAgent);
  const anyInput = userAgent !== null || hints !== null;

  const browser = buildBrowser(parsed, hints, anyInput);
  let os = buildOS(parsed, hints, anyInput);
  const { device: merged, fromHints } = mergeDevice(parsed, hints);
  const cls = classify(parsed, merged, os.name, hints, signals ?? NO_SIGNALS);

  let vendor = merged.vendor;
  let model = merged.model;
  let modelCode = merged.modelCode;
  let deviceStatus: DetectionStatus =
    cls.status === 'unknown' ? missingStatus(anyInput) : cls.status === 'inferred' || merged.inferred ? 'inferred' : 'detected';

  if (cls.ipadDesktopMode) {
    model = 'iPad';
    modelCode = null;
    deviceStatus = 'inferred';
    // Safari's own version tracks the iPadOS release.
    const safariVersion = browser.name === 'Safari' ? browser.version : null;
    os = { name: 'iPadOS', version: safariVersion, status: 'inferred', source: 'browser-api' };
  }

  const bot: BotInfo = parsed.bot
    ? { isBot: true, name: parsed.bot.name, category: parsed.bot.category }
    : { isBot: false, name: null, category: null };

  if (bot.isBot) {
    // Crawlers impersonate real devices; do not report the disguise as hardware.
    vendor = null;
    model = null;
    modelCode = null;
  }

  const device: DeviceDetails = {
    type: cls.type,
    vendor,
    model,
    modelCode,
    status: deviceStatus,
    source: fromHints && cls.source === 'user-agent' ? 'client-hints' : cls.source,
  };

  const sources = new Set<DetectionSource>();
  if (parsed.ua) sources.add('user-agent');
  if (hints) sources.add('client-hints');
  if (cls.source === 'browser-api') sources.add('browser-api');
  if (fromRequest) sources.add('request');

  const type = cls.type;
  return {
    type,
    isMobile: type === 'mobile',
    isTablet: type === 'tablet',
    isDesktop: type === 'desktop',
    isTV: type === 'tv',
    isConsole: type === 'console',
    isWearable: type === 'wearable',
    isBot: type === 'bot',
    browser,
    os,
    device,
    cpu: buildCpu(parsed, hints, anyInput),
    bot,
    userAgent,
    sources: [...sources],
    confidence: confidenceOf(device, browser, os, bot),
    clientHints: !hints ? 'none' : hints.highEntropy ? 'high-entropy' : 'low-entropy',
  };
}

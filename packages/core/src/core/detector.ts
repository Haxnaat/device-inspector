import { getMaxTouchPoints, getUserAgent } from '../adapters/browser';
import { createHeaderReader } from '../adapters/node';
import { detectCapabilities, UNAVAILABLE_CAPABILITIES } from '../capabilities/features';
import { readScreen, UNAVAILABLE_SCREEN } from '../capabilities/screen';
import { hintsFromHeaders, readHighEntropyHints, readLowEntropyHints } from '../hints/client-hints';
import { clearParserCache, parseUserAgentRaw } from '../parsers/user-agent.parser';
import type {
  Capabilities,
  ClientHintsData,
  DetectAsyncOptions,
  DetectionSource,
  DetectOptions,
  DeviceInfo,
  HeaderRecord,
  HeadersGetter,
  RequestLike,
  ScreenInfo,
} from '../types';
import { deepFreeze } from './cache';
import { buildIdentity, type Identity } from './identity';

/* Environment caches. Populated lazily on first call, never at import time. */
let envIdentity: Map<boolean, Identity> | null = null;
let envCapabilities: Capabilities | null = null;
let envHighEntropy: ClientHintsData | null = null;
let envHighEntropyRequest: Promise<ClientHintsData | null> | null = null;
let generation = 0;

const customIdentity = /* @__PURE__ */ new WeakMap<object, DeviceInfo>();

function compose(identity: Identity, screen: ScreenInfo, capabilities: Capabilities): DeviceInfo {
  const { sources: identitySources, confidence, clientHints, ...rest } = identity;
  let sources: readonly DetectionSource[] = identitySources;
  const usesBrowserApi = screen.source === 'browser-api' || capabilities !== UNAVAILABLE_CAPABILITIES;
  if (usesBrowserApi && !sources.includes('browser-api')) sources = [...sources, 'browser-api'];

  return Object.freeze({
    ...rest,
    screen,
    capabilities,
    detection: Object.freeze({ sources: Object.freeze([...sources]), confidence, clientHints }),
  });
}

function getEnvironmentIdentity(useClientHints: boolean): Identity {
  envIdentity ??= new Map();
  const cached = envIdentity.get(useClientHints);
  if (cached) return cached;

  const hints = useClientHints ? (envHighEntropy ?? readLowEntropyHints()) : null;
  const identity = deepFreeze(
    buildIdentity({
      userAgent: getUserAgent(),
      hints,
      signals: { maxTouchPoints: getMaxTouchPoints() },
      fromRequest: false,
    }),
  );
  envIdentity.set(useClientHints, identity);
  return identity;
}

function getEnvironmentCapabilities(): Capabilities {
  envCapabilities ??= detectCapabilities();
  return envCapabilities;
}

/**
 * Analyses an arbitrary User-Agent string. Works anywhere, including Node.js.
 * Results are memoised and deeply frozen.
 */
export function parseUserAgent(userAgent: string): DeviceInfo {
  const parsed = parseUserAgentRaw(userAgent);
  const cached = customIdentity.get(parsed);
  if (cached) return cached;
  const identity = buildIdentity({
    userAgent: typeof userAgent === 'string' ? userAgent : '',
    hints: null,
    signals: { maxTouchPoints: null },
    fromRequest: false,
  });
  const info = deepFreeze(compose(identity, UNAVAILABLE_SCREEN, UNAVAILABLE_CAPABILITIES));
  customIdentity.set(parsed, info);
  return info;
}

/**
 * Detects the current device synchronously.
 *
 * In the browser this reads `navigator.userAgent`, low-entropy Client Hints,
 * screen metrics and feature support. On the server (no `window`) it returns
 * a result whose fields are marked `unavailable`; use `detectFromRequest()`
 * there instead.
 */
export function detectDevice(options: DetectOptions = {}): DeviceInfo {
  if (options.userAgent !== undefined) {
    const base = parseUserAgent(options.userAgent);
    if (!options.includeScreen && !options.includeCapabilities) return base;
    const { screen: _screen, capabilities: _capabilities, detection, ...rest } = base;
    return compose(
      { ...rest, sources: detection.sources, confidence: detection.confidence, clientHints: detection.clientHints },
      options.includeScreen ? readScreen() : UNAVAILABLE_SCREEN,
      options.includeCapabilities ? getEnvironmentCapabilities() : UNAVAILABLE_CAPABILITIES,
    );
  }

  const identity = getEnvironmentIdentity(options.useClientHints !== false);
  return compose(
    identity,
    options.includeScreen === false ? UNAVAILABLE_SCREEN : readScreen(),
    options.includeCapabilities === false ? UNAVAILABLE_CAPABILITIES : getEnvironmentCapabilities(),
  );
}

/**
 * Like `detectDevice()`, but first requests high-entropy Client Hints
 * (`navigator.userAgentData.getHighEntropyValues`) where supported. This can
 * reveal the exact Windows version, Android model and full browser version.
 * Never rejects: falls back to the synchronous result.
 */
export async function detectDeviceAsync(options: DetectAsyncOptions = {}): Promise<DeviceInfo> {
  const { timeout, ...syncOptions } = options;
  if (options.userAgent !== undefined || options.useClientHints === false) return detectDevice(syncOptions);

  if (!envHighEntropy) {
    const startedIn = generation;
    envHighEntropyRequest ??= readHighEntropyHints(timeout);
    const hints = await envHighEntropyRequest;
    if (startedIn === generation) {
      envHighEntropyRequest = null;
      if (hints?.highEntropy) {
        envHighEntropy = hints;
        envIdentity = null;
      }
    }
  }
  return detectDevice(syncOptions);
}

/**
 * Detects the device that sent an HTTP request, from `User-Agent` and
 * `Sec-CH-UA-*` headers. Accepts Node `IncomingMessage`, Express `req`,
 * Fetch API `Request`, a `Headers` instance or a plain header object.
 */
export function detectFromRequest(request: RequestLike | HeaderRecord | HeadersGetter | null | undefined): DeviceInfo {
  const read = createHeaderReader(request);
  const userAgent = read('user-agent');
  const hints = hintsFromHeaders(read);
  if (!hints && userAgent !== null) {
    const base = parseUserAgent(userAgent);
    const sources = Object.freeze([...base.detection.sources, 'request' as const]);
    return Object.freeze({ ...base, detection: Object.freeze({ ...base.detection, sources }) });
  }
  const identity = buildIdentity({ userAgent, hints, signals: { maxTouchPoints: null }, fromRequest: true });
  return deepFreeze(compose(identity, UNAVAILABLE_SCREEN, UNAVAILABLE_CAPABILITIES));
}

/** Current screen metrics (never cached). */
export function getScreen(): ScreenInfo {
  return readScreen();
}

/** Browser feature availability (cached until `refresh()`). */
export function getCapabilities(): Capabilities {
  return getEnvironmentCapabilities();
}

/**
 * Discards cached environment results (identity, capabilities, high-entropy
 * hints) and returns a fresh detection.
 */
export function refresh(options?: DetectOptions): DeviceInfo {
  resetEnvironment();
  return detectDevice(options);
}

/** Clears every cache, including memoised User-Agent parses. */
export function clearCache(): void {
  resetEnvironment();
  clearParserCache();
}

function resetEnvironment(): void {
  generation++;
  envIdentity = null;
  envCapabilities = null;
  envHighEntropy = null;
  envHighEntropyRequest = null;
}

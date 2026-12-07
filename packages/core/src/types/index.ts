/** High-level device category. */
export type DeviceType =
  | 'mobile'
  | 'tablet'
  | 'desktop'
  | 'tv'
  | 'console'
  | 'wearable'
  | 'xr'
  | 'bot'
  | 'unknown';

/**
 * How a value was obtained.
 *
 * - `detected`: read directly from an explicit signal (e.g. an `iPhone` token).
 * - `inferred`: derived from indirect evidence and may be wrong (e.g. iPadOS
 *   presenting a desktop Safari User-Agent, identified via touch points).
 * - `unknown`: a signal was available but did not identify the value.
 * - `unavailable`: the information source does not exist in this runtime
 *   (e.g. screen size during server-side rendering).
 */
export type DetectionStatus = 'detected' | 'inferred' | 'unknown' | 'unavailable';

/** Where a value came from. */
export type DetectionSource = 'user-agent' | 'client-hints' | 'browser-api' | 'request';

export type Confidence = 'high' | 'medium' | 'low';

export type BrowserEngine = 'Blink' | 'WebKit' | 'Gecko' | 'Trident' | 'EdgeHTML' | 'Presto';

export type Orientation = 'portrait' | 'landscape';

export type CpuArchitecture = 'x64' | 'x86' | 'arm64' | 'arm';

export type BotCategory =
  | 'search-engine'
  | 'social'
  | 'ai'
  | 'seo'
  | 'monitoring'
  | 'automation'
  | 'library'
  | 'crawler';

export interface FieldMeta {
  readonly status: DetectionStatus;
  /** `null` when nothing could be determined. */
  readonly source: DetectionSource | null;
}

export interface BrowserInfo extends FieldMeta {
  readonly name: string | null;
  /** Full version string as reported, e.g. `"131.0.0.0"`. */
  readonly version: string | null;
  readonly majorVersion: number | null;
  readonly engine: BrowserEngine | null;
}

export interface OSInfo extends FieldMeta {
  readonly name: string | null;
  /**
   * `null` when the version is not exposed or is known to be frozen by the
   * browser (e.g. Windows 10/11 both report `Windows NT 10.0`).
   */
  readonly version: string | null;
}

export interface DeviceDetails extends FieldMeta {
  readonly type: DeviceType;
  readonly vendor: string | null;
  /** Marketing name when known with certainty, otherwise the raw model code. */
  readonly model: string | null;
  /** Raw model identifier as exposed by the browser, e.g. `"SM-S931B"`. */
  readonly modelCode: string | null;
}

export interface CpuInfo extends FieldMeta {
  readonly architecture: CpuArchitecture | null;
}

export interface BotInfo {
  readonly isBot: boolean;
  readonly name: string | null;
  readonly category: BotCategory | null;
}

export interface ScreenInfo extends FieldMeta {
  readonly width: number | null;
  readonly height: number | null;
  readonly availWidth: number | null;
  readonly availHeight: number | null;
  readonly viewportWidth: number | null;
  readonly viewportHeight: number | null;
  readonly pixelRatio: number | null;
  readonly orientation: Orientation | null;
}

/**
 * Browser feature availability. Each value is `null` when it cannot be
 * determined (for example on the server).
 */
export interface Capabilities {
  readonly touch: boolean | null;
  readonly maxTouchPoints: number | null;
  readonly pointerEvents: boolean | null;
  readonly localStorage: boolean | null;
  readonly sessionStorage: boolean | null;
  readonly cookies: boolean | null;
  readonly webGL: boolean | null;
  readonly webWorkers: boolean | null;
  readonly serviceWorkers: boolean | null;
  readonly webAssembly: boolean | null;
  readonly webRTC: boolean | null;
  readonly geolocation: boolean | null;
  readonly notifications: boolean | null;
  readonly screenOrientation: boolean | null;
}

/** Level of User-Agent Client Hints data that contributed to the result. */
export type ClientHintsLevel = 'none' | 'low-entropy' | 'high-entropy';

export interface DetectionInfo {
  /** All sources that contributed to this result. */
  readonly sources: readonly DetectionSource[];
  /** Overall confidence in the device type, browser and OS. */
  readonly confidence: Confidence;
  readonly clientHints: ClientHintsLevel;
}

export interface DeviceInfo {
  readonly type: DeviceType;
  readonly isMobile: boolean;
  readonly isTablet: boolean;
  readonly isDesktop: boolean;
  readonly isTV: boolean;
  readonly isConsole: boolean;
  readonly isWearable: boolean;
  readonly isBot: boolean;

  readonly browser: BrowserInfo;
  readonly os: OSInfo;
  readonly device: DeviceDetails;
  readonly cpu: CpuInfo;
  readonly bot: BotInfo;
  readonly screen: ScreenInfo;
  readonly capabilities: Capabilities;
  readonly detection: DetectionInfo;

  /** The User-Agent string that was analysed, or `null` if none was available. */
  readonly userAgent: string | null;
}

export interface DetectOptions {
  /** Analyse this User-Agent instead of `navigator.userAgent`. Disables Client Hints. */
  userAgent?: string;
  /** Read screen information from the browser. Default `true`. */
  includeScreen?: boolean;
  /** Probe browser feature availability. Default `true`. */
  includeCapabilities?: boolean;
  /** Use `navigator.userAgentData` when available. Default `true`. */
  useClientHints?: boolean;
}

export interface DetectAsyncOptions extends DetectOptions {
  /** Maximum time to wait for high-entropy Client Hints, in ms. Default `1000`. */
  timeout?: number;
}

/** A `Headers`-like object (Fetch API, Next.js, undici). */
export interface HeadersGetter {
  get(name: string): string | null;
}

/** Plain header record (Node.js `http.IncomingMessage`, Express). */
export type HeaderRecord = Record<string, string | readonly string[] | undefined>;

/** Anything with request headers. Express, Node `http`, Fetch `Request`, Next.js. */
export interface RequestLike {
  readonly headers?: HeaderRecord | HeadersGetter | null | undefined;
}

/** A brand entry from User-Agent Client Hints. */
export interface ClientHintBrand {
  readonly brand: string;
  readonly version: string;
}

/** Normalised Client Hints input, from `navigator.userAgentData` or request headers. */
export interface ClientHintsData {
  readonly brands: readonly ClientHintBrand[] | null;
  readonly fullVersionList: readonly ClientHintBrand[] | null;
  readonly mobile: boolean | null;
  readonly platform: string | null;
  readonly platformVersion: string | null;
  readonly model: string | null;
  readonly architecture: string | null;
  readonly bitness: string | null;
  readonly formFactors: readonly string[] | null;
  readonly highEntropy: boolean;
}

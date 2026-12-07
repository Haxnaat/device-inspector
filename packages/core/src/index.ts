export {
  clearCache,
  detectDevice,
  detectDeviceAsync,
  detectFromRequest,
  getCapabilities,
  getScreen,
  parseUserAgent,
  refresh,
} from './core/detector';

export {
  getDevice,
  getDeviceType,
  isBot,
  isConsole,
  isDesktop,
  isMobile,
  isTablet,
  isTV,
  isWearable,
} from './helpers/device';
export { getOS, isAndroid, isChromeOS, isIOS, isIPadOS, isLinux, isMacOS, isWindows } from './helpers/os';
export {
  getBrowser,
  isChrome,
  isChromium,
  isEdge,
  isFirefox,
  isOpera,
  isSafari,
  isSamsungInternet,
} from './helpers/browser';

export { ACCEPT_CH, CLIENT_HINTS_HEADERS, isClientHintsAvailable } from './hints/client-hints';

export type {
  BotCategory,
  BotInfo,
  BrowserEngine,
  BrowserInfo,
  Capabilities,
  ClientHintBrand,
  ClientHintsData,
  ClientHintsLevel,
  Confidence,
  CpuArchitecture,
  CpuInfo,
  DetectAsyncOptions,
  DetectionInfo,
  DetectionSource,
  DetectionStatus,
  DetectOptions,
  DeviceDetails,
  DeviceInfo,
  DeviceType,
  FieldMeta,
  HeaderRecord,
  HeadersGetter,
  OSInfo,
  Orientation,
  RequestLike,
  ScreenInfo,
} from './types';

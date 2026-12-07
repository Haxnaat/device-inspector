# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] - Unreleased

### Added

- `detectDevice()`: synchronous detection of the current environment.
- `detectDeviceAsync()`: detection enriched with high-entropy User-Agent Client Hints, with a timeout and never rejecting.
- `parseUserAgent()`: parses any User-Agent string. It works in Node.js, memoises results in an LRU cache, and returns deeply frozen results.
- `detectFromRequest()`: detection from `User-Agent` and `Sec-CH-UA-*` request headers. Works with Node `http`, Express, Fetch `Request` and `Headers`.
- `getScreen()`, `getCapabilities()`, `refresh()`, `clearCache()` and `isClientHintsAvailable()`.
- Helpers:
  - Device type: `isMobile`, `isTablet`, `isDesktop`, `isTV`, `isConsole`, `isWearable` and `isBot`.
  - OS: `isAndroid`, `isIOS`, `isIPadOS`, `isWindows`, `isMacOS`, `isLinux` and `isChromeOS`.
  - Browser: `isChrome`, `isChromium`, `isFirefox`, `isSafari`, `isEdge`, `isOpera` and `isSamsungInternet`.
  - Getters: `getBrowser`, `getOS`, `getDevice` and `getDeviceType`.
- Per-field `status` (`detected` / `inferred` / `unknown` / `unavailable`) and `source` metadata, plus an overall `detection.confidence`.
- iPadOS desktop-mode detection through `maxTouchPoints`.
- Handling of reduced User-Agent strings: Android `K`, Windows NT 10.0, macOS 10.15.7 and the iOS 18.6 freeze.
- Bot detection with categories: search-engine, ai, social, seo, monitoring, automation, library and crawler.
- `ACCEPT_CH` and `CLIENT_HINTS_HEADERS` constants for servers.
- ESM and CommonJS builds with TypeScript declarations for both. No runtime dependencies.

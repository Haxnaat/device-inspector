# device-inspector

Device, browser, OS and capability detection that tells you **how sure it is**.

- One function call: `detectDevice()`
- Zero runtime dependencies, about 11 KB min+gzip (tree-shakeable)
- Works in browsers, Node.js, edge runtimes, SSR and every framework
- User-Agent Client Hints support (sync and async)
- Every field reports whether it was `detected`, `inferred`, `unknown` or `unavailable`, and where it came from
- No telemetry, no network requests, no fingerprinting

```ts
import { detectDevice } from 'device-inspector';

const device = detectDevice();

device.type;          // 'mobile'
device.browser.name;  // 'Chrome'
device.os.name;       // 'Android'
device.isMobile;      // true
```

---

## Contents

1. [Introduction](#introduction)
2. [Why device-inspector?](#why-device-inspector)
3. [Installation](#installation)
4. [Quick start](#quick-start)
5. [API reference](#api-reference)
6. [Browser detection](#browser-detection)
7. [Operating system detection](#operating-system-detection)
8. [Device detection](#device-detection)
9. [Client Hints](#client-hints)
10. [Browser capabilities](#browser-capabilities)
11. [Screen information](#screen-information)
12. [Node.js usage](#nodejs-usage)
13. [SSR usage](#ssr-usage)
14. [Custom User-Agent parsing](#custom-user-agent-parsing)
15. [TypeScript support](#typescript-support)
16. [Examples](#examples)
17. [Browser compatibility](#browser-compatibility)
18. [Limitations](#limitations)
19. [Contributing](#contributing)
20. [License](#license)

---

## Introduction

`device-inspector` identifies the device, browser, operating system and browser features of the current user, or of any User-Agent string or HTTP request you give it.

It combines three sources of information:

| Source | Used for | Available |
| --- | --- | --- |
| User-Agent string | browser, OS, device, bots | everywhere |
| User-Agent Client Hints | exact browser/OS versions, Android model, form factor | Chromium browsers, HTTPS |
| Browser APIs | screen, touch, feature support, iPad detection | browsers only |

## Why device-inspector?

**It does not pretend.** Modern browsers deliberately hide information. Chrome reports every Android phone as `Android 10; K`, and Windows 11 says `Windows NT 10.0` just like Windows 10. iPads ask for desktop sites by pretending to be Macs. Many libraries return a confident-looking wrong answer in these cases. `device-inspector` returns `null` or marks the value as `inferred`, so you can decide what to do.

```ts
parseUserAgent(windows11ChromeUA).os;
// { name: 'Windows', version: null, status: 'detected', source: 'user-agent' }

(await detectDeviceAsync()).os;           // in Chrome/Edge on Windows 11
// { name: 'Windows', version: '11', status: 'detected', source: 'client-hints' }
```

**It is safe everywhere.** Nothing runs at import time, and no browser global is touched until you call a function. Every browser API access is guarded, so it works under SSR, in Web Workers, in sandboxed iframes and in private browsing.

**It is small and fast.** It has no dependencies. Parsing a new User-Agent takes about 11 µs, and repeat lookups are memoised (about 0.06 µs).

## Installation

```bash
npm install device-inspector
# or
pnpm add device-inspector
yarn add device-inspector
```

Framework integrations (optional):

```bash
npm install @device-inspector/react    # React 18+ hooks
npm install @device-inspector/vue      # Vue 3.3+ composables
npm install @device-inspector/angular  # Angular 16+ signals
```

## Quick start

```ts
import { detectDevice, isMobile, isIOS } from 'device-inspector';

const device = detectDevice();

if (device.isMobile) {
  console.log(`${device.device.vendor ?? 'Unknown'} phone running ${device.os.name}`);
}

// Helpers reuse the same cached detection:
if (isIOS()) {
  // ...
}
```

A typical result for a Samsung Galaxy S25 running Chrome:

```js
{
  type: 'mobile',
  isMobile: true, isTablet: false, isDesktop: false,
  isTV: false, isConsole: false, isWearable: false, isBot: false,

  browser: { name: 'Chrome', version: '131.0.6778.81', majorVersion: 131, engine: 'Blink',
             status: 'detected', source: 'user-agent' },
  os:      { name: 'Android', version: '15', status: 'detected', source: 'user-agent' },
  device:  { type: 'mobile', vendor: 'Samsung', model: 'Galaxy S25', modelCode: 'SM-S931B',
             status: 'detected', source: 'user-agent' },
  cpu:     { architecture: null, status: 'unknown', source: null },
  bot:     { isBot: false, name: null, category: null },

  screen: { width: 412, height: 915, availWidth: 412, availHeight: 915,
            viewportWidth: 412, viewportHeight: 839, pixelRatio: 2.625,
            orientation: 'portrait', status: 'detected', source: 'browser-api' },

  capabilities: { touch: true, maxTouchPoints: 5, pointerEvents: true,
                  localStorage: true, sessionStorage: true, cookies: true,
                  webGL: true, webWorkers: true, serviceWorkers: true,
                  webAssembly: true, webRTC: true, geolocation: true,
                  notifications: true, screenOrientation: true },

  detection: { sources: ['user-agent', 'browser-api'], confidence: 'high', clientHints: 'none' },
  userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S931B) ...'
}
```

> Note: since 2023, Chrome for Android sends `Android 10; K` instead of the real version and model. For that UA the result is `version: null, model: null`, and `detectDeviceAsync()` recovers both through Client Hints.

## API reference

### Detection

| Function | Returns | Description |
| --- | --- | --- |
| `detectDevice(options?)` | `DeviceInfo` | Detects the current environment synchronously. |
| `detectDeviceAsync(options?)` | `Promise<DeviceInfo>` | Same, enriched with high-entropy Client Hints. Never rejects. |
| `parseUserAgent(ua)` | `DeviceInfo` | Parses any User-Agent string. Works in Node.js. Memoised. |
| `detectFromRequest(req)` | `DeviceInfo` | Detects from HTTP request headers (UA + `Sec-CH-UA-*`). |
| `getScreen()` | `ScreenInfo` | Current screen and viewport metrics (never cached). |
| `getCapabilities()` | `Capabilities` | Browser feature support (cached). |
| `refresh(options?)` | `DeviceInfo` | Clears environment caches and detects again. |
| `clearCache()` | `void` | Clears all caches, including parsed User-Agents. |
| `isClientHintsAvailable()` | `boolean` | Whether `navigator.userAgentData` exists. |

### Helpers

Every helper takes an optional `DeviceInfo`. Without one it inspects the current environment, using the same cached detection as `detectDevice()`.

| Device | OS | Browser | Getters |
| --- | --- | --- | --- |
| `isMobile` | `isAndroid` | `isChrome` | `getDevice` |
| `isTablet` | `isIOS` (iOS + iPadOS) | `isFirefox` | `getDeviceType` |
| `isDesktop` | `isIPadOS` | `isSafari` | `getBrowser` |
| `isTV` | `isWindows` | `isEdge` | `getOS` |
| `isConsole` | `isMacOS` | `isOpera` | `getScreen` |
| `isWearable` | `isLinux` | `isSamsungInternet` | `getCapabilities` |
| `isBot` | `isChromeOS` | `isChromium` (any Blink browser) | |

```ts
import { detectFromRequest, isMobile } from 'device-inspector';

isMobile();                         // current browser
isMobile(detectFromRequest(req));   // a specific request
```

`isChrome()` means Google Chrome only. Edge, Opera, Brave and Samsung Internet return `false`; use `isChromium()` to match every Blink browser.

### Options

```ts
detectDevice({
  includeScreen: true,        // read screen/viewport (default true)
  includeCapabilities: true,  // probe browser features (default true)
  useClientHints: true,       // read navigator.userAgentData (default true)
  userAgent: '...',           // analyse this UA instead (disables Client Hints)
});

await detectDeviceAsync({ timeout: 1000 }); // max wait for high-entropy hints, ms
```

When you pass `userAgent`, screen and capabilities default to off, because they describe the current browser and not the UA you passed.

### Result transparency

Most sections include a `status` and a `source`:

| `status` | Meaning |
| --- | --- |
| `detected` | Read from an explicit signal, such as an `iPhone` token or a Client Hint. |
| `inferred` | Derived from indirect evidence and may be wrong, such as an iPad identified by touch points. |
| `unknown` | Input was available but did not identify the value. |
| `unavailable` | The source does not exist in this runtime, such as screen data on the server. |

| `source` | Meaning |
| --- | --- |
| `user-agent` | The User-Agent string |
| `client-hints` | `navigator.userAgentData` or `Sec-CH-UA-*` headers |
| `browser-api` | Browser APIs (`screen`, `maxTouchPoints`) |
| `request` | Listed in `detection.sources` for results from `detectFromRequest()` |

`detection.confidence` summarises the result. It is `high` when the device type, browser and OS were all detected, `medium` when any of them was inferred, and `low` when the device type is unknown.

## Browser detection

These browsers are covered by tests:

| Browser | Engine | Notes |
| --- | --- | --- |
| Chrome (desktop, Android, iOS) | Blink / WebKit on iOS | |
| Edge (Chromium, legacy EdgeHTML, Android, iOS) | Blink / EdgeHTML / WebKit | |
| Firefox (desktop, Android, iOS) | Gecko / WebKit on iOS | |
| Safari (macOS, iOS, iPadOS) | WebKit | |
| Opera, Opera Mini | Blink / Presto | |
| Samsung Internet | Blink | |
| Brave | Blink | Identified through Client Hints brands only (its UA matches Chrome's) |
| Internet Explorer 10–11 | Trident | |
| Vivaldi, Yandex, MIUI Browser, Huawei Browser, Amazon Silk, Oculus Browser | Blink | |
| Android WebView, Facebook in-app (iOS), BlackBerry Browser | Blink / WebKit | |

The parser also recognises other browsers, such as UC Browser, DuckDuckGo, Whale, QQ Browser, Coc Coc, Instagram and Snapchat, but these do not have dedicated test fixtures yet.

On iOS and iPadOS every browser uses WebKit, and `engine` reflects that.

```ts
const { browser } = parseUserAgent(ua);
browser.name;          // 'Edge'
browser.version;       // '131.0.2903.86'
browser.majorVersion;  // 131
browser.engine;        // 'Blink'
```

## Operating system detection

These are tested: Windows, macOS, Linux, ChromeOS, Android, iOS, iPadOS, Windows Phone, KaiOS, HarmonyOS, Tizen, webOS, tvOS, Roku OS, Symbian, BlackBerry OS and FreeBSD.

Rules also exist for OpenBSD, NetBSD, Solaris, Fuchsia, OpenHarmony, watchOS and Cast OS, but they do not have dedicated fixtures yet.

Versions that browsers freeze are reported as `null` rather than guessed:

| User-Agent says | Reality | Result from the UA alone |
| --- | --- | --- |
| `Windows NT 10.0` | Windows 10 **or 11** | `version: null` (use Client Hints) |
| `Mac OS X 10_15_7` | Any macOS since 10.15 | `version: null` |
| `Android 10; K` | Any Android version | `version: null` (use Client Hints) |
| `iPhone OS 18_6` + `Version/26.0` | iOS 26 | `version: '26.0'`, `status: 'inferred'` |

## Device detection

`device.type` is one of `mobile`, `tablet`, `desktop`, `tv`, `console`, `wearable`, `xr`, `bot` or `unknown`.

Screen width is **never** used to classify devices: a 1024 px viewport could be a phone in landscape, a tablet or a small laptop. Classification follows this order of precedence:

1. Bot tokens
2. Explicit device tokens (TV, console, XR headset, watch)
3. Client Hints form factor (`formFactors`, async only)
4. Explicit phone or tablet tokens (`iPhone`, `iPad`, known tablet models)
5. OS heuristics (Android without `Mobile` is a tablet, marked `inferred`)

**Vendors (tested):** Apple, Samsung, Google, Xiaomi (including Redmi), Huawei, OnePlus, Motorola, Oppo, Realme, Vivo, Sony, Microsoft (Xbox), Nokia, LG, Amazon, Lenovo, HTC, Asus, ZTE, Nintendo, Meta and Roku.

Rules also exist for Honor, POCO, Tecno, Infinix and Nothing.

**Models:** `modelCode` is the raw identifier the browser exposed, for example `SM-S931B`. `model` is a marketing name (`Galaxy S25`) only when the code is in a small verified table. Otherwise `model` repeats the raw code. Models are never guessed. iPhones and iPads do not expose their model, so the result is `'iPhone'` or `'iPad'`.

Some model-code families are shared between brands. For example, Oppo and OnePlus both use `CPH` codes, and Huawei and Honor share the same three-letter codes. In these cases the vendor is reported with `status: 'inferred'`.

**iPadOS desktop mode.** iPads send a Mac User-Agent by default. In the browser, `detectDevice()` checks `navigator.maxTouchPoints`. Macs report 0 touch points and iPads report 5, so a touch-capable "Mac" is reported as `{ type: 'tablet', model: 'iPad', status: 'inferred' }` with `os.name: 'iPadOS'`. On the server this signal does not exist. There, a Safari Mac UA is reported as `desktop` with `status: 'inferred'`.

**Tested:**

- **Smart TVs:** Samsung Tizen, LG webOS, Android TV, Fire TV, Chromecast, Roku, Apple TV, Sony Bravia and HbbTV sets.
- **Consoles:** PlayStation 4 and 5, Xbox One and Series X|S, and Nintendo Switch and 3DS.
- **XR and wearables:** Meta Quest and Galaxy Watch.

**Recognised, but without dedicated fixtures yet:** Google TV, Philips, Hisense, PlayStation 3/Vita, Wii/Wii U, Pico, Pixel Watch, Apple Watch and Wear OS.

**Bots** are detected by name and category. The categories are `search-engine`, `ai`, `social`, `seo`, `monitoring`, `automation`, `library` and `crawler`. For example:

```ts
parseUserAgent('Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)').bot;
// { isBot: true, name: 'GPTBot', category: 'ai' }
```

A crawler's claimed device (for example Googlebot's "Nexus 5X") is not reported as hardware.

## Client Hints

[User-Agent Client Hints](https://developer.mozilla.org/docs/Web/API/User-Agent_Client_Hints_API) are available in Chromium browsers (Chrome, Edge, Opera, Samsung Internet, Brave) in secure contexts. Safari and Firefox do not support them.

- **`detectDevice()`** reads the low-entropy hints synchronously: brands, `mobile` and `platform`. This is how Brave is identified, and how Android in desktop mode is recognised.
- **`detectDeviceAsync()`** also calls `getHighEntropyValues()` for `platformVersion`, `model`, `fullVersionList`, `architecture`, `bitness` and `formFactors`. The result is cached, so later `detectDevice()` calls include it as well.

```ts
const basic = detectDevice();               // fast, synchronous
const detailed = await detectDeviceAsync(); // exact versions where the browser allows

detailed.detection.clientHints; // 'none' | 'low-entropy' | 'high-entropy'
```

`detectDeviceAsync()` never rejects. If hints are missing, blocked by `Permissions-Policy`, rejected or slower than `timeout`, it resolves with the synchronous result.

## Browser capabilities

```ts
import { getCapabilities } from 'device-inspector';

const caps = getCapabilities();
if (caps.webGL) { /* ... */ }
```

| Capability | How it is checked |
| --- | --- |
| `touch`, `maxTouchPoints` | `navigator.maxTouchPoints`, with `ontouchstart` as a fallback |
| `pointerEvents` | `PointerEvent` exists |
| `localStorage`, `sessionStorage` | Writes and removes a probe key (catches private mode and sandboxed iframes) |
| `cookies` | `navigator.cookieEnabled` |
| `webGL` | Creates a context, then releases it immediately (no renderer info is read) |
| `webWorkers`, `serviceWorkers` | `Worker` exists; `navigator.serviceWorker` exists (secure contexts only) |
| `webAssembly`, `webRTC` | `WebAssembly.instantiate` exists; `RTCPeerConnection` exists |
| `geolocation`, `notifications` | The API exists. **No permission is requested.** |
| `screenOrientation` | `screen.orientation` exists |

Capabilities are separate from device classification. A touch screen does not make a device "mobile".

On the server every capability is `null`.

## Screen information

```ts
import { getScreen } from 'device-inspector';

const s = getScreen();
// { width, height, availWidth, availHeight, viewportWidth, viewportHeight,
//   pixelRatio, orientation: 'portrait' | 'landscape' | null, status, source }
```

Screen data is read fresh on every call. To track changes, call `getScreen()` (or `detectDevice()`) in `resize` and `orientationchange` listeners. The framework packages do this for you.

## Node.js usage

`detectFromRequest()` accepts a Node `IncomingMessage`, an Express or Fastify request, a Fetch API `Request`, a `Headers` instance, or a plain header object. It has no dependency on Express.

```js
import http from 'node:http';
import { detectFromRequest, ACCEPT_CH } from 'device-inspector';

http.createServer((req, res) => {
  const device = detectFromRequest(req);

  // Optional: ask Chromium browsers for high-entropy hints on later requests.
  res.setHeader('Accept-CH', ACCEPT_CH);
  res.setHeader('Vary', 'User-Agent, Sec-CH-UA-Mobile, Sec-CH-UA-Platform');

  res.end(device.isMobile ? 'mobile site' : 'desktop site');
}).listen(3000);
```

```ts
// Express
app.get('/', (req, res) => {
  const { type, browser, os, isBot } = detectFromRequest(req);
  res.json({ type, browser: browser.name, os: os.name, isBot });
});

// Next.js route handler / edge / Cloudflare Workers / Hono
export function GET(request: Request) {
  const device = detectFromRequest(request);
  return Response.json({ type: device.type });
}
```

Missing headers are handled: a request without a User-Agent gives `type: 'unknown'` with `status: 'unavailable'`.

## SSR usage

On the server, `detectDevice()` does not throw. It returns a result whose fields are marked `unavailable`, because there is no browser to inspect. Detect from the request on the server, then hand the result to the client:

```tsx
// Next.js App Router (server component)
import { headers } from 'next/headers';
import { detectFromRequest } from 'device-inspector';
import { DeviceProvider } from '@device-inspector/react';

export default async function Layout({ children }) {
  const initial = detectFromRequest({ headers: await headers() });
  return <DeviceProvider initial={initial}>{children}</DeviceProvider>;
}
```

The React, Vue and Angular packages render the server result first. They switch to live detection after hydration, so the markup never mismatches.

## Custom User-Agent parsing

```ts
import { parseUserAgent } from 'device-inspector';

const result = parseUserAgent(
  'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
);
result.type;     // 'tablet'
result.os;       // { name: 'iPadOS', version: '17.5', ... }
```

Results are memoised in a 100-entry LRU cache and deeply frozen, so sharing them is safe. Input longer than 1,024 characters is truncated before parsing, which protects against slow-regex attacks. Non-string input returns an `unknown` result instead of throwing.

## TypeScript support

The package is written in strict TypeScript and ships declarations for both ESM (`.d.ts`) and CommonJS (`.d.cts`). All result types are exported:

```ts
import type { DeviceInfo, DeviceType, BrowserInfo, DetectionStatus, Capabilities } from 'device-inspector';

function track(device: DeviceInfo) {
  if (device.device.status === 'inferred') {
    // handle uncertainty explicitly
  }
}
```

## Examples

The repository's `examples/` folder contains runnable examples:

- `examples/vanilla`: a plain HTML page using the ESM build
- `examples/node`: a Node `http` server and an Express-style handler
- `examples/react`, `examples/vue`, `examples/angular`: framework integrations

**Serve a lighter page to phones:**

```ts
const { isMobile, capabilities } = detectDevice();
if (isMobile && capabilities.webGL === false) loadStaticHero();
```

**Skip analytics for bots on the server:**

```ts
if (!detectFromRequest(req).isBot) recordPageView(req);
```

**Show the right download button:**

```ts
const { os } = detectDevice();
const href = os.name === 'Windows' ? '/app.exe' : os.name === 'macOS' ? '/app.dmg' : '/download';
```

## Browser compatibility

- **Runtime:** ES2020. It works in all evergreen browsers, Safari 14+, Node.js 18+, Deno, Bun, Cloudflare Workers and Vercel Edge.
- **Detection of old browsers:** IE 10/11, legacy Edge, Opera Presto and other old browsers are *detected* when their User-Agent is parsed on a server. Running the library *inside* IE11 requires transpiling it to ES5.
- **Module formats:** ESM (`import`) and CommonJS (`require`), with types for both.

## Limitations

These limits come from browsers and platforms, not from this library:

- **User-Agent reduction.** Chrome freezes Android versions and models (`Android 10; K`), Windows versions (`NT 10.0`) and minor browser versions (`131.0.0.0`). Safari freezes macOS at 10.15.7 and, since Safari 26, iOS at 18.6. These values come back as `null` or `inferred`. Client Hints can recover them in Chromium only.
- **Client Hints** are Chromium-only, require HTTPS, and can be disabled by `Permissions-Policy` or privacy settings. On the server, high-entropy hints arrive only after you send `Accept-CH`, and only on subsequent requests.
- **iPads** cannot be told apart from Macs on the server when Safari requests desktop sites. In the browser, the touch-point check is a strong signal, but it is still reported as `inferred`.
- **Desktop mode** on Android phones is detectable only through Client Hints in Chromium browsers. In Firefox desktop mode, the phone is reported as a Linux desktop.
- **Laptops versus desktops** cannot be distinguished. No browser exposes this information.
- **Device models** are limited to what the browser exposes. iPhone and iPad models are never exposed. Marketing names are provided for a small verified set of codes.
- **Bots** that impersonate browsers cannot be identified from the User-Agent alone.
- **Spoofing.** Every User-Agent and Client Hint can be changed by the user or by extensions. Never use this library for security decisions.

### Privacy

`device-inspector` makes no network requests, sends no telemetry, stores nothing, and does no fingerprinting (no canvas, audio or font probing, and no reading of WebGL renderer strings). It reads only information the runtime explicitly exposes. The `localStorage`/`sessionStorage` probe writes one key and removes it immediately.

## Contributing

Contributions are welcome, especially new real-world User-Agent fixtures.

```bash
git clone <repository-url>
cd device-inspector
npm install
npm run build       # build all packages
npm test            # run all test suites
npm run typecheck
npm run lint
npm run bench -w device-inspector
```

When adding detection rules:

1. Add a **real** User-Agent string to `packages/core/tests/fixtures/user-agents.ts`.
2. Add the expected result to the matching table test.
3. Do not add marketing names for model codes unless they can be verified.

## License

[MIT](./LICENSE)

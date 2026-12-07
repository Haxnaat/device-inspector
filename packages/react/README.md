# @device-inspector/react

React hooks for [device-inspector](https://www.npmjs.com/package/device-inspector). They are SSR- and hydration-safe and work with React 18 and 19, Next.js (App and Pages Router), Remix and Vite.

```bash
npm install device-inspector @device-inspector/react
```

## `useDevice(options?)`

```tsx
import { useDevice } from '@device-inspector/react';

export function Hero() {
  const device = useDevice();
  return device.isMobile ? <MobileHero /> : <DesktopHero />;
}
```

`useDevice` returns a `DeviceInfo` and re-renders when the viewport or orientation changes. Updates are throttled to one per animation frame, and only happen when screen values actually change.

| Option | Default | Description |
| --- | --- | --- |
| `initial` | `undefined` | Result used for server rendering and hydration, usually from `detectFromRequest`. |
| `watch` | `true` | Listen to `resize` and `orientationchange`. |
| `includeScreen`, `includeCapabilities`, `useClientHints`, `userAgent` | | Passed to `detectDevice`. |

During server rendering and the first client render, the hook returns `initial`. If you don't provide `initial`, it returns a result whose fields are marked `unavailable`. After hydration it switches to live detection, so the server and client markup always match.

## `useDeviceAsync(options?)`

This hook starts with the synchronous result and then upgrades it with high-entropy Client Hints, such as the exact Windows version, the Android model and the full browser version, where the browser allows.

## `<DeviceProvider>` and `useDeviceContext()`

These run detection once and share the result with the components below them:

```tsx
// app/layout.tsx (Next.js App Router, a server component)
import { headers } from 'next/headers';
import { detectFromRequest } from 'device-inspector';
import { DeviceProvider } from '@device-inspector/react';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initial = detectFromRequest({ headers: await headers() });
  return (
    <html>
      <body>
        <DeviceProvider initial={initial}>{children}</DeviceProvider>
      </body>
    </html>
  );
}
```

```tsx
'use client';
import { useDeviceContext } from '@device-inspector/react';

export function DownloadButton() {
  const { os } = useDeviceContext();
  return <a href={os.name === 'macOS' ? '/app.dmg' : '/app.exe'}>Download</a>;
}
```

The bundle starts with a `'use client'` directive, so its hooks can be imported from React Server Component trees.

## License

MIT

# @device-inspector/angular

Angular providers and a signal-based `injectDevice()` for [device-inspector](https://www.npmjs.com/package/device-inspector). The package is SSR-safe and works with Angular 16+, both zoneless and with zone.js.

```bash
npm install device-inspector @device-inspector/angular
```

The package is decorator-free and ships as plain ESM, so it needs no `ng-packagr` partial compilation and works in AOT and JIT builds.

## Setup (optional)

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideDeviceInspector } from '@device-inspector/angular';

export const appConfig: ApplicationConfig = {
  providers: [provideDeviceInspector({ clientHints: true })],
};
```

Without `provideDeviceInspector`, the defaults apply.

## `injectDevice(options?)`

```ts
import { Component, computed } from '@angular/core';
import { injectDevice } from '@device-inspector/angular';

@Component({
  selector: 'app-banner',
  template: `
    @if (device().isMobile) { <app-mobile-banner /> } @else { <app-desktop-banner /> }
    <small>{{ label() }}</small>
  `,
})
export class BannerComponent {
  readonly device = injectDevice();
  readonly label = computed(() => `${this.device().browser.name} on ${this.device().os.name}`);
}
```

`injectDevice` returns a read-only `Signal<DeviceInfo>` that updates on `resize` and `orientationchange`. It must be called in an injection context, such as a constructor, a field initializer or `runInInjectionContext`. Its listeners are removed through `DestroyRef`.

| Option | Default | Description |
| --- | --- | --- |
| `initial` | `undefined` | Result to use on the server, usually from `detectFromRequest`. |
| `watch` | `true` | Listen to viewport changes. |
| `clientHints` | `false` | Also request high-entropy Client Hints. |
| `includeScreen`, `includeCapabilities`, `useClientHints`, `userAgent`, `timeout` | | Passed to `device-inspector`. |

## `DEVICE_INFO` token

A one-off snapshot, for services that don't need live updates:

```ts
import { inject } from '@angular/core';
import { DEVICE_INFO } from '@device-inspector/angular';

const device = inject(DEVICE_INFO);
```

## Server-side rendering

Pass the request-based result from your server entry point:

```ts
// server.ts (Express + @angular/ssr)
import { detectFromRequest } from 'device-inspector';
import { provideDeviceInspector } from '@device-inspector/angular';

server.get('*', (req, res, next) => {
  commonEngine
    .render({
      bootstrap,
      url: req.originalUrl,
      providers: [provideDeviceInspector({ initial: detectFromRequest(req) })],
    })
    .then((html) => res.send(html))
    .catch(next);
});
```

## License

MIT

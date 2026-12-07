# @device-inspector/vue

Vue 3 composables and a plugin for [device-inspector](https://www.npmjs.com/package/device-inspector). They are safe to use with SSR in Nuxt and Vite SSR.

```bash
npm install device-inspector @device-inspector/vue
```

## `useDevice(options?)`

```vue
<script setup lang="ts">
import { useDevice } from '@device-inspector/vue';

const device = useDevice();
</script>

<template>
  <MobileNav v-if="device.isMobile" />
  <DesktopNav v-else />
  <p>{{ device.browser.name }} on {{ device.os.name }}</p>
</template>
```

`useDevice` returns a read-only `ShallowRef<DeviceInfo>`. Inside a component, detection starts in `onMounted`, so the server render and client hydration match. Listeners are removed in `onBeforeUnmount`.

| Option | Default | Description |
| --- | --- | --- |
| `initial` | `undefined` | Result used for SSR and before mount, usually from `detectFromRequest`. |
| `watch` | `true` | Listen to `resize` and `orientationchange`. |
| `clientHints` | `false` | Also request high-entropy Client Hints after mount. |
| `includeScreen`, `includeCapabilities`, `useClientHints`, `userAgent`, `timeout` | | Passed to `device-inspector`. |

## Plugin

```ts
import { createApp } from 'vue';
import { DeviceInspectorPlugin } from '@device-inspector/vue';

createApp(App).use(DeviceInspectorPlugin, { clientHints: true }).mount('#app');
```

```ts
import { injectDevice } from '@device-inspector/vue';

const device = injectDevice(); // the shared ref, or a local useDevice() without the plugin
```

The plugin also exposes `$device` in templates. Its listeners are removed when the app unmounts (requires Vue 3.5+).

## Nuxt

```ts
// plugins/device.ts
import { detectFromRequest } from 'device-inspector';
import { DeviceInspectorPlugin } from '@device-inspector/vue';

export default defineNuxtPlugin((nuxtApp) => {
  const event = useRequestEvent();
  const initial = event ? detectFromRequest(event.node.req) : undefined;
  nuxtApp.vueApp.use(DeviceInspectorPlugin, { initial });
});
```

## License

MIT

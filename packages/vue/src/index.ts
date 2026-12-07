import { detectDevice, detectDeviceAsync, type DetectAsyncOptions, type DeviceInfo } from 'device-inspector';
import {
  getCurrentInstance,
  inject,
  onBeforeUnmount,
  onMounted,
  shallowReadonly,
  shallowRef,
  type App,
  type InjectionKey,
  type Plugin,
  type ShallowRef,
} from 'vue';

export interface UseDeviceOptions extends DetectAsyncOptions {
  /**
   * Result used during server rendering and before mount, typically from
   * `detectFromRequest(req)`. Without it, fields are marked `unavailable`
   * until the component mounts in the browser.
   */
  initial?: DeviceInfo;
  /** Re-read screen data on resize and orientation changes. Default `true`. */
  watch?: boolean;
  /** Also request high-entropy Client Hints after mount. Default `false`. */
  clientHints?: boolean;
}

export type DeviceRef = Readonly<ShallowRef<DeviceInfo>>;

const EVENTS = ['resize', 'orientationchange'] as const;

function serverResult(options: UseDeviceOptions): DeviceInfo {
  const { initial, watch: _w, clientHints: _c, timeout: _t, ...detectOptions } = options;
  return initial ?? detectDevice({ ...detectOptions, includeScreen: false, includeCapabilities: false });
}

/**
 * Starts live detection for `device` and returns a cleanup function.
 * Safe to call on the server (does nothing).
 */
function start(device: ShallowRef<DeviceInfo>, options: UseDeviceOptions): () => void {
  if (typeof window === 'undefined') return () => {};
  const { initial: _i, watch = true, clientHints = false, timeout, ...detectOptions } = options;
  let active = true;

  device.value = detectDevice(detectOptions);

  if (clientHints) {
    detectDeviceAsync({ ...detectOptions, ...(timeout !== undefined ? { timeout } : {}) }).then((info) => {
      if (active) device.value = info;
    });
  }

  const update = () => {
    device.value = detectDevice(detectOptions);
  };
  if (watch) for (const event of EVENTS) window.addEventListener(event, update, { passive: true });

  return () => {
    active = false;
    if (watch) for (const event of EVENTS) window.removeEventListener(event, update);
  };
}

/**
 * Reactive device information. Inside a component, detection runs in
 * `onMounted` so server and client render identical markup.
 */
export function useDevice(options: UseDeviceOptions = {}): DeviceRef {
  const device = shallowRef<DeviceInfo>(serverResult(options));

  if (getCurrentInstance()) {
    let stop: (() => void) | undefined;
    onMounted(() => {
      stop = start(device, options);
    });
    onBeforeUnmount(() => stop?.());
  } else {
    // Outside a component (e.g. in a store): start immediately in the browser.
    start(device, options);
  }

  return shallowReadonly(device) as DeviceRef;
}

export const DEVICE_INJECTION_KEY: InjectionKey<DeviceRef> = Symbol('device-inspector');

/**
 * App-wide device information:
 * `app.use(DeviceInspectorPlugin, options)` then `injectDevice()` or `$device`.
 */
export const DeviceInspectorPlugin: Plugin<[UseDeviceOptions?]> = {
  install(app: App, options: UseDeviceOptions = {}) {
    const device = shallowRef<DeviceInfo>(serverResult(options));
    const stop = start(device, options);
    const appWithUnmount = app as App & { onUnmount?: (fn: () => void) => void };
    appWithUnmount.onUnmount?.(stop);
    const readonlyDevice = shallowReadonly(device) as DeviceRef;
    app.provide(DEVICE_INJECTION_KEY, readonlyDevice);
    app.config.globalProperties['$device'] = readonlyDevice;
  },
};

/** Returns the plugin-provided device, or creates a component-local one. */
export function injectDevice(options: UseDeviceOptions = {}): DeviceRef {
  return inject(DEVICE_INJECTION_KEY, null) ?? useDevice(options);
}

declare module 'vue' {
  interface ComponentCustomProperties {
    /** Provided by `DeviceInspectorPlugin`. */
    $device: DeviceRef;
  }
}

export type { DeviceInfo } from 'device-inspector';

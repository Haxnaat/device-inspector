import {
  DestroyRef,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  signal,
  type EnvironmentProviders,
  type Signal,
} from '@angular/core';
import { detectDevice, detectDeviceAsync, type DetectAsyncOptions, type DeviceInfo } from 'device-inspector';

export interface DeviceInspectorOptions extends DetectAsyncOptions {
  /**
   * Result to use during server-side rendering, typically
   * `detectFromRequest(req)` from your server entry point.
   */
  initial?: DeviceInfo;
  /** Re-read screen data on resize and orientation changes. Default `true`. */
  watch?: boolean;
  /** Also request high-entropy Client Hints. Default `false`. */
  clientHints?: boolean;
}

/*
 * Built without decorators or ng-packagr: tokens with factories work in both
 * AOT and JIT builds without Angular's partial compilation.
 */

export const DEVICE_INSPECTOR_OPTIONS = new InjectionToken<DeviceInspectorOptions>('DEVICE_INSPECTOR_OPTIONS', {
  providedIn: 'root',
  factory: () => ({}),
});

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function detectOptionsOf(options: DeviceInspectorOptions): DetectAsyncOptions {
  const { initial: _i, watch: _w, clientHints: _c, ...rest } = options;
  return rest;
}

/** One-off device snapshot for the current injector. */
export const DEVICE_INFO = new InjectionToken<DeviceInfo>('DEVICE_INFO', {
  providedIn: 'root',
  factory: () => {
    const options = inject(DEVICE_INSPECTOR_OPTIONS);
    if (!isBrowser() && options.initial) return options.initial;
    return detectDevice(detectOptionsOf(options));
  },
});

/** Configures device-inspector for the application (`bootstrapApplication` / `ApplicationConfig`). */
export function provideDeviceInspector(options: DeviceInspectorOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: DEVICE_INSPECTOR_OPTIONS, useValue: options }]);
}

const EVENTS = ['resize', 'orientationchange'] as const;

/**
 * Returns a read-only signal with live device information. Must be called in
 * an injection context (constructor, field initializer or `runInInjectionContext`).
 * Listeners are removed automatically when the owning context is destroyed.
 */
export function injectDevice(options: DeviceInspectorOptions = {}): Signal<DeviceInfo> {
  const merged = { ...inject(DEVICE_INSPECTOR_OPTIONS), ...options };
  const detectOptions = detectOptionsOf(merged);
  const device = signal<DeviceInfo>(inject(DEVICE_INFO));

  if (isBrowser()) {
    const destroyRef = inject(DestroyRef);
    let active = true;
    destroyRef.onDestroy(() => {
      active = false;
    });

    if (merged.clientHints) {
      detectDeviceAsync(detectOptions).then((info) => {
        if (active) device.set(info);
      });
    }

    if (merged.watch !== false) {
      const update = () => device.set(detectDevice(detectOptions));
      for (const event of EVENTS) window.addEventListener(event, update, { passive: true });
      destroyRef.onDestroy(() => {
        for (const event of EVENTS) window.removeEventListener(event, update);
      });
    }
  }

  return device.asReadonly();
}

export type { DeviceInfo } from 'device-inspector';

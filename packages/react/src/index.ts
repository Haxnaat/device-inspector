import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { detectDevice, detectDeviceAsync, type DetectAsyncOptions, type DeviceInfo } from 'device-inspector';

export interface UseDeviceOptions extends DetectAsyncOptions {
  /**
   * Result used during server rendering and hydration, typically from
   * `detectFromRequest(req)`. Without it the server snapshot has every field
   * marked `unavailable`.
   */
  initial?: DeviceInfo;
  /** Re-read screen data on resize and orientation changes. Default `true`. */
  watch?: boolean;
}

interface DeviceStore {
  subscribe(onChange: () => void): () => void;
  getSnapshot(): DeviceInfo;
  getServerSnapshot(): DeviceInfo;
}

const EVENTS = ['resize', 'orientationchange'] as const;

function sameScreen(a: DeviceInfo, b: DeviceInfo): boolean {
  const x = a.screen;
  const y = b.screen;
  return (
    x.width === y.width &&
    x.height === y.height &&
    x.viewportWidth === y.viewportWidth &&
    x.viewportHeight === y.viewportHeight &&
    x.pixelRatio === y.pixelRatio &&
    x.orientation === y.orientation
  );
}

function createDeviceStore(options: UseDeviceOptions): DeviceStore {
  const { initial, watch = true, timeout: _timeout, ...detectOptions } = options;
  let snapshot: DeviceInfo | null = null;
  let serverSnapshot: DeviceInfo | null = null;

  const read = (): DeviceInfo => {
    snapshot ??= detectDevice(detectOptions);
    return snapshot;
  };

  return {
    getSnapshot: read,
    getServerSnapshot() {
      serverSnapshot ??= initial ?? detectDevice({ ...detectOptions, includeScreen: false, includeCapabilities: false });
      return serverSnapshot;
    },
    subscribe(onChange) {
      if (!watch || typeof window === 'undefined') return () => {};
      let frame = 0;
      const update = () => {
        frame = 0;
        const next = detectDevice(detectOptions);
        if (snapshot && sameScreen(snapshot, next)) return;
        snapshot = next;
        onChange();
      };
      const schedule = () => {
        if (frame) return;
        frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(update) : (setTimeout(update, 16) as unknown as number);
      };
      for (const event of EVENTS) window.addEventListener(event, schedule);
      return () => {
        for (const event of EVENTS) window.removeEventListener(event, schedule);
        if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      };
    },
  };
}

function optionsKey(options: UseDeviceOptions): string {
  const { initial, ...rest } = options;
  return `${JSON.stringify(rest)}|${initial?.userAgent ?? ''}`;
}

/**
 * Returns device information for the current browser and keeps screen data
 * up to date. Hydration-safe: the server and first client render use
 * `options.initial` (or an "unavailable" result) and the client then updates.
 */
export function useDevice(options: UseDeviceOptions = {}): DeviceInfo {
  const key = optionsKey(options);
  const store = useMemo(() => createDeviceStore(options), [key]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

/**
 * Like `useDevice`, then enriches the result with high-entropy Client Hints
 * (exact Windows version, Android model, full browser version) when available.
 */
export function useDeviceAsync(options: UseDeviceOptions = {}): DeviceInfo {
  const base = useDevice(options);
  const [enriched, setEnriched] = useState<DeviceInfo | null>(null);
  const { initial: _initial, watch: _watch, ...detectOptions } = options;
  const key = JSON.stringify(detectOptions);

  useEffect(() => {
    let active = true;
    detectDeviceAsync(detectOptions).then((info) => {
      if (active) setEnriched(info);
    });
    return () => {
      active = false;
    };
  }, [key]);

  if (!enriched) return base;
  // Keep live screen data from the synchronous store.
  return enriched.screen === base.screen ? enriched : { ...enriched, screen: base.screen };
}

const DeviceContext = createContext<DeviceInfo | null>(null);

export interface DeviceProviderProps extends UseDeviceOptions {
  children?: ReactNode;
}

/** Detects once and shares the result with `useDeviceContext()` below it. */
export function DeviceProvider({ children, ...options }: DeviceProviderProps) {
  const device = useDevice(options);
  return createElement(DeviceContext.Provider, { value: device }, children);
}

/** Reads the device from the nearest `<DeviceProvider>`. */
export function useDeviceContext(): DeviceInfo {
  const device = useContext(DeviceContext);
  if (!device) throw new Error('useDeviceContext() must be used inside <DeviceProvider>.');
  return device;
}

export type { DeviceInfo } from 'device-inspector';

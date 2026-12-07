import {
  createEnvironmentInjector,
  Injector,
  runInInjectionContext,
  ɵINJECTOR_SCOPE as INJECTOR_SCOPE,
  type EnvironmentInjector,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import { clearCache, parseUserAgent } from 'device-inspector';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEVICE_INFO, injectDevice, provideDeviceInspector } from '../src';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

/** A root environment injector, as created by `bootstrapApplication`. */
function createRoot(providers: (Provider | EnvironmentProviders)[] = []): EnvironmentInjector {
  return createEnvironmentInjector(
    [{ provide: INJECTOR_SCOPE, useValue: 'root' }, ...providers],
    Injector.NULL as EnvironmentInjector,
  );
}

beforeEach(() => {
  Object.defineProperty(window.navigator, 'userAgent', { value: IPHONE, configurable: true });
  clearCache();
});
afterEach(() => clearCache());

describe('Angular integration', () => {
  it('provides DEVICE_INFO from the root injector without configuration', () => {
    const root = createRoot();
    const info = root.get(DEVICE_INFO);
    expect(info.type).toBe('mobile');
    expect(info.os.name).toBe('iOS');
  });

  it('injectDevice returns a live read-only signal', () => {
    const root = createRoot([provideDeviceInspector()]);
    const device = runInInjectionContext(root, () => injectDevice());
    expect(device().isMobile).toBe(true);
    expect('set' in device).toBe(false);

    (window as unknown as { happyDOM: { setViewport(size: { width: number; height: number }): void } }).happyDOM.setViewport({ width: 300, height: 640 });
    window.dispatchEvent(new Event('resize'));
    expect(device().screen.viewportWidth).toBe(300);
  });

  it('removes listeners when the injector is destroyed', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const root = createRoot();
    runInInjectionContext(root, () => injectDevice());
    root.destroy();
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('orientationchange', expect.any(Function));
  });

  it('honours options passed to provideDeviceInspector', () => {
    const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    const root = createRoot([provideDeviceInspector({ userAgent: windows, watch: false })]);
    const device = runInInjectionContext(root, () => injectDevice());
    expect(device().isDesktop).toBe(true);
  });

  it('uses the server-provided result during SSR', () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    const initial = parseUserAgent(IPHONE);
    const root = createRoot([provideDeviceInspector({ initial })]);
    const device = runInInjectionContext(root, () => injectDevice());
    expect(device()).toBe(initial);
  });
});

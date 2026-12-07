import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from '../../src';
import { UA } from '../fixtures/user-agents';

afterEach(() => api.clearCache());

describe('server-side rendering (no window/document)', () => {
  it('runs in a plain Node.js environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('detectDevice() returns an "unavailable" result instead of throwing', () => {
    const info = api.detectDevice();
    expect(info).toMatchObject({
      type: 'unknown',
      isMobile: false,
      isDesktop: false,
      userAgent: null,
      browser: { name: null, status: 'unavailable' },
      os: { name: null, status: 'unavailable' },
      device: { type: 'unknown', status: 'unavailable' },
      screen: { status: 'unavailable' },
      detection: { sources: [], confidence: 'low', clientHints: 'none' },
    });
  });

  it('ignores the server runtime navigator.userAgent (Node.js, Deno, Bun)', () => {
    for (const ua of ['Node.js/22', 'Deno/2.1.4', 'Bun/1.1.38']) {
      vi.stubGlobal('navigator', { userAgent: ua });
      api.clearCache();
      expect(api.detectDevice().userAgent).toBeNull();
    }
  });

  it('every helper is safe to call on the server', () => {
    const helpers = [
      api.isMobile,
      api.isTablet,
      api.isDesktop,
      api.isTV,
      api.isConsole,
      api.isWearable,
      api.isBot,
      api.isAndroid,
      api.isIOS,
      api.isIPadOS,
      api.isWindows,
      api.isMacOS,
      api.isLinux,
      api.isChromeOS,
      api.isChrome,
      api.isChromium,
      api.isFirefox,
      api.isSafari,
      api.isEdge,
      api.isOpera,
      api.isSamsungInternet,
    ];
    for (const helper of helpers) expect(helper()).toBe(false);
    expect(api.getDeviceType()).toBe('unknown');
    expect(api.getBrowser().status).toBe('unavailable');
    expect(api.getOS().status).toBe('unavailable');
    expect(api.getDevice().status).toBe('unavailable');
  });

  it('parseUserAgent() works on the server', () => {
    expect(api.parseUserAgent(UA.iphoneSafari).isMobile).toBe(true);
  });

  it('detectDevice({ userAgent }) analyses a supplied UA on the server', () => {
    const info = api.detectDevice({ userAgent: UA.windowsChrome });
    expect(info.browser.name).toBe('Chrome');
    expect(info.screen.status).toBe('unavailable');
  });

  it('importing the module does not touch browser globals', async () => {
    const names = ['window', 'document', 'navigator', 'screen', 'localStorage'];
    const original = new Map(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const touched: string[] = [];
    for (const name of names) {
      Object.defineProperty(globalThis, name, {
        configurable: true,
        get() {
          touched.push(name);
          return undefined;
        },
      });
    }
    try {
      vi.resetModules();
      await import('../../src/index');
      expect(touched).toEqual([]);
    } finally {
      for (const [name, descriptor] of original) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete (globalThis as Record<string, unknown>)[name];
      }
    }
  });
});

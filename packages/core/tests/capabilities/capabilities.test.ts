import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCache, detectDevice, getCapabilities, refresh } from '../../src';
import { UA } from '../fixtures/user-agents';
import { stubBrowser } from '../utils/env';

beforeEach(() => clearCache());
afterEach(() => clearCache());

describe('capability detection', () => {
  it('detects available features', () => {
    vi.stubGlobal('PointerEvent', function PointerEvent() {});
    vi.stubGlobal('Worker', function Worker() {});
    vi.stubGlobal('RTCPeerConnection', function RTCPeerConnection() {});
    vi.stubGlobal('Notification', function Notification() {});
    const { loseContext } = stubBrowser({
      userAgent: UA.iphoneSafari,
      maxTouchPoints: 5,
      webGL: true,
      screen: { orientation: { type: 'portrait-primary' } },
      navigatorExtras: { geolocation: {}, serviceWorker: {} },
    });

    expect(getCapabilities()).toEqual({
      touch: true,
      maxTouchPoints: 5,
      pointerEvents: true,
      localStorage: true,
      sessionStorage: true,
      cookies: true,
      webGL: true,
      webWorkers: true,
      serviceWorkers: true,
      webAssembly: true,
      webRTC: true,
      geolocation: true,
      notifications: true,
      screenOrientation: true,
    });
    // The WebGL probe releases its context immediately.
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('reports missing APIs as false rather than throwing', () => {
    vi.stubGlobal('PointerEvent', undefined);
    vi.stubGlobal('Worker', undefined);
    vi.stubGlobal('RTCPeerConnection', undefined);
    vi.stubGlobal('webkitRTCPeerConnection', undefined);
    vi.stubGlobal('Notification', undefined);
    vi.stubGlobal('WebAssembly', undefined);
    stubBrowser({ userAgent: UA.windows7IE11, maxTouchPoints: 0, cookieEnabled: false });

    expect(getCapabilities()).toMatchObject({
      touch: false,
      maxTouchPoints: 0,
      pointerEvents: false,
      cookies: false,
      webGL: false,
      webWorkers: false,
      serviceWorkers: false,
      webAssembly: false,
      webRTC: false,
      geolocation: false,
      notifications: false,
      screenOrientation: false,
    });
  });

  it('treats throwing storage (private mode, sandboxed iframes) as unavailable', () => {
    stubBrowser({ userAgent: UA.iphoneSafari, storageThrows: true });
    expect(getCapabilities()).toMatchObject({ localStorage: false, sessionStorage: false });
  });

  it('handles a window whose storage getter throws', () => {
    const { win } = stubBrowser({ userAgent: UA.windowsChrome });
    Object.defineProperty(win, 'localStorage', {
      get() {
        throw new DOMException('SecurityError');
      },
    });
    expect(getCapabilities().localStorage).toBe(false);
  });

  it('touch support does not change the device type', () => {
    stubBrowser({ userAgent: UA.windowsChrome, maxTouchPoints: 10 });
    const info = detectDevice();
    expect(info.capabilities.touch).toBe(true);
    expect(info.type).toBe('desktop');
  });

  it('is cached until refresh()', () => {
    const { navigator } = stubBrowser({ userAgent: UA.windowsChrome, cookieEnabled: true });
    expect(getCapabilities().cookies).toBe(true);
    navigator.cookieEnabled = false;
    expect(getCapabilities().cookies).toBe(true);
    refresh();
    expect(getCapabilities().cookies).toBe(false);
  });

  it('can be skipped with includeCapabilities: false', () => {
    const { document } = stubBrowser({ userAgent: UA.windowsChrome, webGL: true });
    const info = detectDevice({ includeCapabilities: false });
    expect(info.capabilities.webGL).toBeNull();
    expect(document.createElement).not.toHaveBeenCalled();
  });

  it('returns all-null capabilities on the server', () => {
    expect(Object.values(getCapabilities()).every((v) => v === null)).toBe(true);
  });
});

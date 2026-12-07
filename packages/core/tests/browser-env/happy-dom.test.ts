// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearCache,
  detectDevice,
  detectDeviceAsync,
  getCapabilities,
  getDeviceType,
  getScreen,
  isDesktop,
  isMobile,
  parseUserAgent,
} from '../../src';

beforeEach(() => clearCache());
afterEach(() => clearCache());

/** Integration test against a DOM implementation rather than hand-made stubs. */
describe('in a DOM environment (happy-dom)', () => {
  it('detects from the real navigator.userAgent', () => {
    const info = detectDevice();
    expect(info.userAgent).toBe(navigator.userAgent);
    expect(info.detection.sources).toContain('user-agent');
    expect(info.detection.sources).toContain('browser-api');
    // happy-dom's UA has no browser token; the result must match the pure parser.
    const parsed = parseUserAgent(navigator.userAgent);
    expect(info.browser).toEqual(parsed.browser);
    expect(info.os).toEqual(parsed.os);
  });

  it('reads screen and viewport metrics from the DOM', () => {
    const screen = getScreen();
    expect(screen.status).toBe('detected');
    expect(screen.viewportWidth).toBe(window.innerWidth);
    expect(screen.viewportHeight).toBe(window.innerHeight);
    expect(['portrait', 'landscape']).toContain(screen.orientation);
  });

  it('probes capabilities without throwing', () => {
    const caps = getCapabilities();
    expect(caps.localStorage).toBe(true);
    expect(caps.sessionStorage).toBe(true);
    expect(typeof caps.touch).toBe('boolean');
    expect(window.localStorage.length).toBe(0);
  });

  it('helpers agree with detectDevice()', () => {
    const info = detectDevice();
    expect(isMobile()).toBe(info.isMobile);
    expect(isDesktop()).toBe(info.isDesktop);
    expect(getDeviceType()).toBe(info.type);
  });

  it('detectDeviceAsync resolves in a DOM without Client Hints', async () => {
    const info = await detectDeviceAsync();
    expect(info.type).toBe(detectDevice().type);
  });
});

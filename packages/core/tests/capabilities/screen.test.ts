import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearCache, detectDevice, getScreen } from '../../src';
import { UA } from '../fixtures/user-agents';
import { stubBrowser } from '../utils/env';

beforeEach(() => clearCache());
afterEach(() => clearCache());

describe('screen detection', () => {
  it('reads screen, viewport and pixel ratio', () => {
    stubBrowser({
      userAgent: UA.androidChromeGalaxyS25,
      screen: { width: 412, height: 915, availWidth: 412, availHeight: 915, orientation: { type: 'portrait-primary' } },
      innerWidth: 412,
      innerHeight: 839,
      devicePixelRatio: 2.625,
    });
    expect(getScreen()).toEqual({
      width: 412,
      height: 915,
      availWidth: 412,
      availHeight: 915,
      viewportWidth: 412,
      viewportHeight: 839,
      pixelRatio: 2.625,
      orientation: 'portrait',
      status: 'detected',
      source: 'browser-api',
    });
  });

  it('reads landscape from the Screen Orientation API', () => {
    stubBrowser({ screen: { orientation: { type: 'landscape-secondary' } } });
    expect(getScreen().orientation).toBe('landscape');
  });

  it('falls back to matchMedia, then to viewport proportions', () => {
    const { win } = stubBrowser({ innerWidth: 390, innerHeight: 844 });
    expect(getScreen().orientation).toBe('portrait');

    win.matchMedia = (q: string) => ({ matches: q === '(orientation: portrait)' ? false : true });
    expect(getScreen().orientation).toBe('landscape');
  });

  it('is read fresh on every call (never cached)', () => {
    const { win } = stubBrowser({ innerWidth: 800, innerHeight: 600 });
    expect(detectDevice().screen.viewportWidth).toBe(800);
    win.innerWidth = 1200;
    expect(detectDevice().screen.viewportWidth).toBe(1200);
  });

  it('returns null fields for invalid values', () => {
    const { win } = stubBrowser({});
    win.innerWidth = Number.NaN;
    win.devicePixelRatio = -1;
    const screen = getScreen();
    expect(screen.viewportWidth).toBeNull();
    expect(screen.pixelRatio).toBeNull();
  });

  it('is unavailable on the server', () => {
    expect(getScreen()).toMatchObject({ width: null, orientation: null, status: 'unavailable', source: null });
  });

  it('can be skipped with includeScreen: false', () => {
    stubBrowser({ userAgent: UA.windowsChrome });
    expect(detectDevice({ includeScreen: false }).screen.status).toBe('unavailable');
  });
});

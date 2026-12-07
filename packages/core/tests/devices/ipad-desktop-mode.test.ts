import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearCache, detectDevice, isIOS, isIPadOS, isMacOS, isTablet } from '../../src';
import { UA } from '../fixtures/user-agents';
import { stubBrowser } from '../utils/env';

beforeEach(() => clearCache());
afterEach(() => clearCache());

describe('iPadOS desktop-mode User-Agent in the browser', () => {
  it('infers an iPad from a Macintosh UA with multi-touch', () => {
    stubBrowser({ userAgent: UA.ipadDesktopMode, maxTouchPoints: 5 });
    const info = detectDevice();
    expect(info.type).toBe('tablet');
    expect(info.device).toMatchObject({ vendor: 'Apple', model: 'iPad', status: 'inferred', source: 'browser-api' });
    expect(info.os).toMatchObject({ name: 'iPadOS', version: '17.5', status: 'inferred' });
    expect(info.detection.confidence).toBe('medium');
    expect(info.detection.sources).toContain('browser-api');
    expect([isTablet(info), isIPadOS(info), isIOS(info), isMacOS(info)]).toEqual([true, true, true, false]);
  });

  it('confirms a real Mac when there are no touch points', () => {
    stubBrowser({ userAgent: UA.macSafari, maxTouchPoints: 0 });
    const info = detectDevice();
    expect(info.type).toBe('desktop');
    expect(info.device.status).toBe('detected');
    expect(info.os.name).toBe('macOS');
  });

  it('does not treat a single touch point (some Mac setups) as an iPad', () => {
    stubBrowser({ userAgent: UA.macSafari, maxTouchPoints: 1 });
    expect(detectDevice().type).toBe('desktop');
  });

  it('Chrome on macOS is a desktop even with touch points (Client Hints platform)', () => {
    stubBrowser({
      userAgent: UA.macChrome,
      maxTouchPoints: 5,
      userAgentData: { brands: [{ brand: 'Google Chrome', version: '131' }], mobile: false, platform: 'macOS' },
    });
    expect(detectDevice().type).toBe('desktop');
  });
});

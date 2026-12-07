import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCache, detectDevice, detectDeviceAsync, isClientHintsAvailable } from '../../src';
import { parseBrandHeader } from '../../src/hints/client-hints';
import { UA } from '../fixtures/user-agents';
import { stubBrowser } from '../utils/env';

const chromeBrands = [
  { brand: 'Google Chrome', version: '131' },
  { brand: 'Chromium', version: '131' },
  { brand: 'Not_A Brand', version: '24' },
];

beforeEach(() => clearCache());
afterEach(() => clearCache());

describe('low-entropy Client Hints (synchronous)', () => {
  it('reports that Client Hints are unavailable without navigator.userAgentData', () => {
    stubBrowser({ userAgent: UA.iphoneSafari, maxTouchPoints: 5 });
    expect(isClientHintsAvailable()).toBe(false);
    const info = detectDevice();
    expect(info.detection.clientHints).toBe('none');
    expect(info.detection.sources).not.toContain('client-hints');
    expect(info.browser.name).toBe('Safari');
  });

  it('identifies Brave, whose UA is identical to Chrome, from brands', () => {
    stubBrowser({
      userAgent: UA.windowsChrome,
      userAgentData: {
        brands: [
          { brand: 'Brave', version: '131' },
          { brand: 'Chromium', version: '131' },
          { brand: 'Not_A Brand', version: '24' },
        ],
        mobile: false,
        platform: 'Windows',
      },
    });
    const info = detectDevice();
    expect(info.browser).toMatchObject({ name: 'Brave', version: '131', majorVersion: 131, engine: 'Blink', source: 'client-hints' });
    expect(info.detection.clientHints).toBe('low-entropy');
    expect(info.detection.sources).toContain('client-hints');
  });

  it('keeps the UA browser when brands only confirm it', () => {
    stubBrowser({ userAgent: UA.windowsChrome, userAgentData: { brands: chromeBrands, mobile: false, platform: 'Windows' } });
    expect(detectDevice().browser).toMatchObject({ name: 'Chrome', version: '131.0.0.0', source: 'user-agent' });
  });

  it('detects Android phones in desktop mode via platform and mobile hints', () => {
    stubBrowser({
      userAgent: UA.linuxChrome,
      maxTouchPoints: 5,
      userAgentData: { brands: chromeBrands, mobile: true, platform: 'Android' },
    });
    const info = detectDevice();
    expect(info.os).toMatchObject({ name: 'Android', source: 'client-hints' });
    expect(info.type).toBe('mobile');
  });

  it('does not let Client Hints override an explicit TV token', () => {
    stubBrowser({ userAgent: UA.lgWebOSTV, userAgentData: { brands: chromeBrands, mobile: true, platform: 'Linux' } });
    expect(detectDevice().type).toBe('tv');
  });

  it('can be disabled with useClientHints: false', () => {
    stubBrowser({ userAgent: UA.windowsChrome, userAgentData: { brands: [{ brand: 'Brave', version: '131' }], platform: 'Windows' } });
    const info = detectDevice({ useClientHints: false });
    expect(info.browser.name).toBe('Chrome');
    expect(info.detection.clientHints).toBe('none');
  });

  it('survives a userAgentData object with unexpected shapes', () => {
    stubBrowser({
      userAgent: UA.windowsChrome,
      userAgentData: { brands: 'nope' as never, mobile: 'yes' as never, platform: 42 as never },
    });
    const info = detectDevice();
    expect(info.browser.name).toBe('Chrome');
    expect(info.os.name).toBe('Windows');
  });
});

describe('high-entropy Client Hints (asynchronous)', () => {
  it('resolves the exact Windows 11 version, full browser version and architecture', async () => {
    const getHighEntropyValues = vi.fn(async () => ({
      platform: 'Windows',
      platformVersion: '15.0.0',
      architecture: 'x86',
      bitness: '64',
      model: '',
      fullVersionList: [
        { brand: 'Google Chrome', version: '131.0.6778.86' },
        { brand: 'Chromium', version: '131.0.6778.86' },
        { brand: 'Not_A Brand', version: '24.0.0.0' },
      ],
    }));
    stubBrowser({
      userAgent: UA.windowsChrome,
      userAgentData: { brands: chromeBrands, mobile: false, platform: 'Windows', getHighEntropyValues },
    });

    expect(detectDevice().os.version).toBeNull();
    const info = await detectDeviceAsync();
    expect(getHighEntropyValues).toHaveBeenCalledOnce();
    expect(info.os).toMatchObject({ name: 'Windows', version: '11', status: 'detected', source: 'client-hints' });
    expect(info.browser).toMatchObject({ name: 'Chrome', version: '131.0.6778.86', source: 'client-hints' });
    expect(info.cpu).toMatchObject({ architecture: 'x64', source: 'client-hints' });
    expect(info.detection.clientHints).toBe('high-entropy');

    // Enriched result is cached for subsequent synchronous calls.
    expect(detectDevice().os.version).toBe('11');
    await detectDeviceAsync();
    expect(getHighEntropyValues).toHaveBeenCalledOnce();
  });

  it('maps platformVersion 1-12 to Windows 10', async () => {
    stubBrowser({
      userAgent: UA.windowsEdge,
      userAgentData: {
        brands: chromeBrands,
        platform: 'Windows',
        getHighEntropyValues: async () => ({ platformVersion: '10.0.0' }),
      },
    });
    expect((await detectDeviceAsync()).os.version).toBe('10');
  });

  it('recovers the Android model and version hidden by the reduced UA', async () => {
    stubBrowser({
      userAgent: UA.androidChromeReduced,
      maxTouchPoints: 5,
      userAgentData: {
        brands: chromeBrands,
        mobile: true,
        platform: 'Android',
        getHighEntropyValues: async () => ({ platformVersion: '15.0.0', model: 'SM-S931B', formFactors: ['Mobile'] }),
      },
    });
    const sync = detectDevice();
    expect(sync.device.model).toBeNull();

    const info = await detectDeviceAsync();
    expect(info.os).toMatchObject({ name: 'Android', version: '15' });
    expect(info.device).toMatchObject({ type: 'mobile', vendor: 'Samsung', model: 'Galaxy S25', modelCode: 'SM-S931B' });
  });

  it('uses formFactors to classify tablets', async () => {
    stubBrowser({
      userAgent: UA.androidTabletReduced,
      userAgentData: {
        brands: chromeBrands,
        mobile: false,
        platform: 'Android',
        getHighEntropyValues: async () => ({ formFactors: ['Tablet'] }),
      },
    });
    expect(detectDevice().device.status).toBe('inferred');
    const info = await detectDeviceAsync();
    expect(info.type).toBe('tablet');
    expect(info.device).toMatchObject({ status: 'detected', source: 'client-hints' });
  });

  it('falls back to the synchronous result when getHighEntropyValues rejects', async () => {
    stubBrowser({
      userAgent: UA.windowsChrome,
      userAgentData: {
        brands: chromeBrands,
        platform: 'Windows',
        getHighEntropyValues: () => Promise.reject(new DOMException('NotAllowedError')),
      },
    });
    const info = await detectDeviceAsync();
    expect(info.os.version).toBeNull();
    expect(info.detection.clientHints).toBe('low-entropy');
  });

  it('falls back when getHighEntropyValues throws synchronously', async () => {
    stubBrowser({
      userAgent: UA.windowsChrome,
      userAgentData: {
        brands: chromeBrands,
        platform: 'Windows',
        getHighEntropyValues: () => {
          throw new Error('blocked by Permissions-Policy');
        },
      },
    });
    await expect(detectDeviceAsync()).resolves.toMatchObject({ browser: { name: 'Chrome' } });
  });

  it('times out instead of hanging', async () => {
    vi.useFakeTimers();
    try {
      stubBrowser({
        userAgent: UA.windowsChrome,
        userAgentData: { brands: chromeBrands, platform: 'Windows', getHighEntropyValues: () => new Promise(() => {}) },
      });
      const pending = detectDeviceAsync({ timeout: 50 });
      await vi.advanceTimersByTimeAsync(60);
      const info = await pending;
      expect(info.detection.clientHints).toBe('low-entropy');
    } finally {
      vi.useRealTimers();
    }
  });

  it('resolves without Client Hints at all (Safari, Firefox)', async () => {
    stubBrowser({ userAgent: UA.macFirefox });
    const info = await detectDeviceAsync();
    expect(info.browser.name).toBe('Firefox');
    expect(info.detection.clientHints).toBe('none');
  });

  it('works on the server and never rejects', async () => {
    const info = await detectDeviceAsync();
    expect(info.type).toBe('unknown');
  });
});

describe('Sec-CH-UA header parsing', () => {
  it('parses brands and versions, including escaped quotes', () => {
    expect(parseBrandHeader('"Chromium";v="131", "Google Chrome";v="131", "Not_A Brand";v="24"')).toEqual([
      { brand: 'Chromium', version: '131' },
      { brand: 'Google Chrome', version: '131' },
      { brand: 'Not_A Brand', version: '24' },
    ]);
    expect(parseBrandHeader('"Not\\"A;Brand";v="99"')).toEqual([{ brand: 'Not"A;Brand', version: '99' }]);
  });

  it('returns null for empty or malformed headers', () => {
    expect(parseBrandHeader('')).toBeNull();
    expect(parseBrandHeader('garbage')).toBeNull();
    expect(parseBrandHeader(null)).toBeNull();
  });
});

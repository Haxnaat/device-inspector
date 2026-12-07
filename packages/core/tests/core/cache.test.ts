import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearCache, detectDevice, parseUserAgent, refresh } from '../../src';
import { LRUCache } from '../../src/core/cache';
import { UA } from '../fixtures/user-agents';
import { stubBrowser } from '../utils/env';

beforeEach(() => clearCache());
afterEach(() => clearCache());

describe('caching and immutability', () => {
  it('memoises parseUserAgent results', () => {
    expect(parseUserAgent(UA.windowsChrome)).toBe(parseUserAgent(UA.windowsChrome));
  });

  it('returns deeply frozen results that consumers cannot mutate', () => {
    const info = parseUserAgent(UA.windowsChrome);
    expect(Object.isFrozen(info)).toBe(true);
    expect(Object.isFrozen(info.browser)).toBe(true);
    expect(Object.isFrozen(info.detection.sources)).toBe(true);
    expect(() => {
      (info.browser as { name: string | null }).name = 'Hacked';
    }).toThrow(TypeError);
    expect(parseUserAgent(UA.windowsChrome).browser.name).toBe('Chrome');
  });

  it('detectDevice returns a new frozen object per call', () => {
    stubBrowser({ userAgent: UA.windowsChrome });
    const a = detectDevice();
    const b = detectDevice();
    expect(a).not.toBe(b);
    expect(a).toEqual(b);
    expect(Object.isFrozen(a)).toBe(true);
    // UA-derived sections are shared safely because they are frozen.
    expect(a.browser).toBe(b.browser);
  });

  it('refresh() picks up environment changes', () => {
    const { navigator } = stubBrowser({ userAgent: UA.windowsChrome });
    expect(detectDevice().browser.name).toBe('Chrome');
    navigator.userAgent = UA.macFirefox;
    expect(detectDevice().browser.name).toBe('Chrome');
    expect(refresh().browser.name).toBe('Firefox');
  });

  it('caches separately with and without Client Hints', () => {
    stubBrowser({ userAgent: UA.windowsChrome, userAgentData: { brands: [{ brand: 'Brave', version: '131' }], platform: 'Windows' } });
    expect(detectDevice().browser.name).toBe('Brave');
    expect(detectDevice({ useClientHints: false }).browser.name).toBe('Chrome');
  });

  it('LRU cache evicts the least recently used entry', () => {
    const lru = new LRUCache<string, number>(2);
    lru.set('a', 1);
    lru.set('b', 2);
    lru.get('a');
    lru.set('c', 3);
    expect(lru.get('b')).toBeUndefined();
    expect(lru.get('a')).toBe(1);
    expect(lru.get('c')).toBe(3);
    expect(lru.size).toBe(2);
  });

  it('parse cache is bounded', () => {
    for (let i = 0; i < 500; i++) parseUserAgent(`${UA.windowsChrome} build/${i}`);
    expect(parseUserAgent(UA.windowsChrome).browser.name).toBe('Chrome');
  });
});

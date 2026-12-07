import { describe, expect, it } from 'vitest';
import { detectDevice, parseUserAgent } from '../../src';
import { MAX_UA_LENGTH } from '../../src/parsers/user-agent.parser';
import { UA } from '../fixtures/user-agents';

describe('unknown, empty and malformed input', () => {
  it('empty User-Agent yields an unknown result', () => {
    const info = parseUserAgent('');
    expect(info).toMatchObject({
      type: 'unknown',
      isMobile: false,
      isTablet: false,
      isDesktop: false,
      isBot: false,
      browser: { name: null, status: 'unknown' },
      os: { name: null, status: 'unknown' },
      device: { type: 'unknown', vendor: null, model: null, status: 'unknown' },
      detection: { confidence: 'low', sources: [] },
    });
  });

  it('whitespace-only User-Agent is treated as empty', () => {
    expect(parseUserAgent('   \n\t ').type).toBe('unknown');
  });

  it.each([
    'Mozilla/5.0',
    'Mozilla/5.0 (',
    ')))(((;;;',
    '\u0000\u0001\u0002',
    '💥 emoji browser 🚀',
    'Mozilla/5.0 (Linux; Android',
    'Mozilla/5.0 (Windows NT; ; ;) Chrome/',
    'Chrome/abc Safari/def Version/ghi',
  ])('does not throw or invent data for %j', (ua) => {
    const info = parseUserAgent(ua);
    expect(info.browser.version === null || /^\d/.test(info.browser.version)).toBe(true);
    expect(info.device.model).toBeNull();
  });

  it('unknown but well-formed UAs report low confidence', () => {
    const info = parseUserAgent('AcmeEmbeddedClient/3.1 (RTOS 7; Widget)');
    expect(info.type).toBe('unknown');
    expect(info.detection.confidence).toBe('low');
  });

  it('accepts non-string input from untyped callers', () => {
    for (const input of [null, undefined, 42, {}, []]) {
      expect(() => parseUserAgent(input as unknown as string)).not.toThrow();
      expect(parseUserAgent(input as unknown as string).type).toBe('unknown');
    }
  });

  it('parses very long and adversarial strings quickly', () => {
    const inputs = [
      'a'.repeat(100_000),
      '('.repeat(50_000),
      `Mozilla/5.0 (Linux; Android 14; ${'x'.repeat(50_000)})`,
      `${'bot'.repeat(20_000)}`,
      `${'Mozilla/5.0 '.repeat(10_000)}`,
      `${'(Android; '.repeat(10_000)}`,
    ];
    for (const ua of inputs) {
      const start = performance.now();
      parseUserAgent(ua);
      expect(performance.now() - start).toBeLessThan(100);
    }
  });

  it('truncates to MAX_UA_LENGTH while still parsing the leading tokens', () => {
    const info = parseUserAgent(`${UA.windowsChrome} ${'x'.repeat(MAX_UA_LENGTH * 2)}`);
    expect(info.browser.name).toBe('Chrome');
    expect(info.userAgent?.length).toBeGreaterThan(MAX_UA_LENGTH);
  });

  it('detectDevice({ userAgent: "" }) does not fall back to the environment', () => {
    expect(detectDevice({ userAgent: '' }).browser.status).toBe('unknown');
  });
});

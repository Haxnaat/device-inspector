import { describe, expect, it } from 'vitest';
import { ACCEPT_CH, CLIENT_HINTS_HEADERS, detectFromRequest, isMobile } from '../../src';
import { UA } from '../fixtures/user-agents';

describe('detectFromRequest', () => {
  it('reads a Node.js / Express style request', () => {
    const info = detectFromRequest({ headers: { 'user-agent': UA.iphoneSafari, host: 'example.com' } });
    expect(info).toMatchObject({ type: 'mobile', browser: { name: 'Safari' }, os: { name: 'iOS', version: '17.5' } });
    expect(info.detection.sources).toEqual(['user-agent', 'request']);
    expect(info.screen.status).toBe('unavailable');
    expect(isMobile(info)).toBe(true);
  });

  it('reads a Fetch API Request (Next.js, Remix, Hono, Workers)', () => {
    const request = new Request('https://example.com', { headers: { 'User-Agent': UA.galaxyTabS9 } });
    expect(detectFromRequest(request).type).toBe('tablet');
  });

  it('accepts a Headers instance or a plain header object directly', () => {
    expect(detectFromRequest(new Headers({ 'user-agent': UA.windowsEdge })).browser.name).toBe('Edge');
    expect(detectFromRequest({ 'User-Agent': UA.macFirefox }).browser.name).toBe('Firefox');
  });

  it('matches header names case-insensitively in plain objects', () => {
    expect(detectFromRequest({ headers: { 'USER-AGENT': UA.pixelChrome } }).device.vendor).toBe('Google');
  });

  it('joins array-valued headers', () => {
    const info = detectFromRequest({ headers: { 'user-agent': [UA.windowsChrome], 'sec-ch-ua': ['"Brave";v="131"', '"Chromium";v="131"'] } });
    expect(info.browser.name).toBe('Brave');
  });

  it('uses Sec-CH-UA headers to enrich detection', () => {
    const info = detectFromRequest({
      headers: {
        'user-agent': UA.androidChromeReduced,
        'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
        'sec-ch-ua-mobile': '?1',
        'sec-ch-ua-platform': '"Android"',
        'sec-ch-ua-platform-version': '"15.0.0"',
        'sec-ch-ua-model': '"SM-S931B"',
        'sec-ch-ua-full-version-list': '"Google Chrome";v="131.0.6778.81", "Chromium";v="131.0.6778.81"',
      },
    });
    expect(info.browser).toMatchObject({ name: 'Chrome', version: '131.0.6778.81', source: 'client-hints' });
    expect(info.os).toMatchObject({ name: 'Android', version: '15', source: 'client-hints' });
    expect(info.device).toMatchObject({ type: 'mobile', vendor: 'Samsung', model: 'Galaxy S25' });
    expect(info.detection.clientHints).toBe('high-entropy');
    expect(info.detection.sources).toEqual(['user-agent', 'client-hints', 'request']);
  });

  it('resolves Windows 11 from Sec-CH-UA-Platform-Version', () => {
    const info = detectFromRequest({
      headers: {
        'user-agent': UA.windowsChrome,
        'sec-ch-ua-platform': '"Windows"',
        'sec-ch-ua-platform-version': '"15.0.0"',
      },
    });
    expect(info.os).toMatchObject({ name: 'Windows', version: '11' });
  });

  it('handles missing headers and missing requests', () => {
    for (const input of [{ headers: {} }, {}, { headers: null }, null, undefined]) {
      const info = detectFromRequest(input);
      expect(info).toMatchObject({ type: 'unknown', userAgent: null, browser: { status: 'unavailable' } });
      expect(info.detection.sources).toEqual(['request']);
    }
  });

  it('handles an empty User-Agent header as unknown (not unavailable)', () => {
    const info = detectFromRequest({ headers: { 'user-agent': '' } });
    expect(info.browser.status).toBe('unknown');
    expect(info.type).toBe('unknown');
  });

  it('detects bots from requests', () => {
    expect(detectFromRequest({ headers: { 'user-agent': UA.googlebot } }).isBot).toBe(true);
  });

  it('survives a throwing Headers implementation', () => {
    const headers = {
      get() {
        throw new Error('boom');
      },
    };
    expect(() => detectFromRequest({ headers })).not.toThrow();
  });

  it('exports an Accept-CH value for opting into high-entropy hints', () => {
    expect(CLIENT_HINTS_HEADERS).toContain('Sec-CH-UA-Model');
    expect(ACCEPT_CH).toBe(CLIENT_HINTS_HEADERS.join(', '));
  });
});

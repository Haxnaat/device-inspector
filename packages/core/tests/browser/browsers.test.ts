import { describe, expect, it } from 'vitest';
import { isChrome, isChromium, isEdge, isFirefox, isOpera, isSafari, isSamsungInternet, parseUserAgent } from '../../src';
import { UA, type FixtureName } from '../fixtures/user-agents';

const cases: [FixtureName, string | null, string | null, string | null][] = [
  // fixture, name, version, engine
  ['windowsChrome', 'Chrome', '131.0.0.0', 'Blink'],
  ['windowsEdge', 'Edge', '131.0.2903.86', 'Blink'],
  ['windowsFirefox', 'Firefox', '133.0', 'Gecko'],
  ['windowsOpera', 'Opera', '115.0.0.0', 'Blink'],
  ['windowsLegacyEdge', 'Edge', '18.19582', 'EdgeHTML'],
  ['windowsVivaldi', 'Vivaldi', '7.0.3495.15', 'Blink'],
  ['windowsYandex', 'Yandex Browser', '24.10.0.0', 'Blink'],
  ['windows7IE11', 'Internet Explorer', '11.0', 'Trident'],
  ['windows8IE10', 'Internet Explorer', '10.0', 'Trident'],
  ['macSafari', 'Safari', '18.1', 'WebKit'],
  ['macChrome', 'Chrome', '131.0.0.0', 'Blink'],
  ['macFirefox', 'Firefox', '133.0', 'Gecko'],
  ['linuxFirefox', 'Firefox', '133.0', 'Gecko'],
  ['linuxChrome', 'Chrome', '131.0.0.0', 'Blink'],
  ['androidChromeGalaxyS25', 'Chrome', '131.0.6778.81', 'Blink'],
  ['samsungInternet', 'Samsung Internet', '27.0', 'Blink'],
  ['androidFirefox', 'Firefox', '133.0', 'Gecko'],
  ['androidWebView', 'Chrome WebView', '119.0.6045.163', 'Blink'],
  ['xiaomiMiui', 'MIUI Browser', '14.4.0', 'Blink'],
  ['huawei', 'Huawei Browser', '14.0.5.302', 'Blink'],
  ['kindleFire', 'Amazon Silk', '130.4.1', 'Blink'],
  ['iphoneSafari', 'Safari', '17.5', 'WebKit'],
  // Every iOS browser uses WebKit regardless of brand.
  ['iphoneChrome', 'Chrome', '131.0.6778.73', 'WebKit'],
  ['iphoneFirefox', 'Firefox', '133.0', 'WebKit'],
  ['iphoneEdge', 'Edge', '131.0.2903.68', 'WebKit'],
  ['iphoneFacebook', 'Facebook', null, 'WebKit'],
  ['operaMini', 'Opera Mini', '9.80', 'Presto'],
  ['metaQuest3', 'Oculus Browser', '33.0.0', 'Blink'],
];

describe('browser detection', () => {
  it.each(cases)('%s -> %s %s (%s)', (fixture, name, version, engine) => {
    const { browser } = parseUserAgent(UA[fixture]);
    expect(browser.name).toBe(name);
    expect(browser.version).toBe(version);
    expect(browser.engine).toBe(engine);
    expect(browser.majorVersion).toBe(version ? Number.parseInt(version, 10) : null);
    expect(browser.status).toBe('detected');
    expect(browser.source).toBe('user-agent');
  });

  it('distinguishes Chromium-based browsers from Chrome', () => {
    const edge = parseUserAgent(UA.windowsEdge);
    expect(isEdge(edge)).toBe(true);
    expect(isChrome(edge)).toBe(false);
    expect(isChromium(edge)).toBe(true);

    const opera = parseUserAgent(UA.windowsOpera);
    expect(isOpera(opera)).toBe(true);
    expect(isChrome(opera)).toBe(false);

    const samsung = parseUserAgent(UA.samsungInternet);
    expect(isSamsungInternet(samsung)).toBe(true);
    expect(isChrome(samsung)).toBe(false);
  });

  it('does not report Chrome on iOS as Safari, or Safari as Chrome', () => {
    expect(isSafari(parseUserAgent(UA.iphoneChrome))).toBe(false);
    expect(isChrome(parseUserAgent(UA.iphoneChrome))).toBe(true);
    expect(isChrome(parseUserAgent(UA.macSafari))).toBe(false);
    expect(isSafari(parseUserAgent(UA.macSafari))).toBe(true);
    expect(isChromium(parseUserAgent(UA.iphoneChrome))).toBe(false);
  });

  it('identifies Firefox on every platform', () => {
    for (const ua of [UA.windowsFirefox, UA.macFirefox, UA.linuxFirefox, UA.androidFirefox, UA.iphoneFirefox]) {
      expect(isFirefox(parseUserAgent(ua))).toBe(true);
    }
    expect(isFirefox(parseUserAgent(UA.windowsChrome))).toBe(false);
  });

  it('reports an unknown browser honestly', () => {
    const { browser } = parseUserAgent('SomeEmbeddedClient/1.0 (RTOS)');
    expect(browser).toMatchObject({ name: null, version: null, majorVersion: null, status: 'unknown', source: null });
  });

  it('does not invent a browser for Samsung TVs whose UA has no browser token', () => {
    expect(parseUserAgent(UA.samsungTizenTV).browser.name).toBeNull();
  });
});

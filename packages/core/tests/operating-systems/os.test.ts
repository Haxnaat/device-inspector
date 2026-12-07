import { describe, expect, it } from 'vitest';
import { isAndroid, isChromeOS, isIOS, isIPadOS, isLinux, isMacOS, isWindows, parseUserAgent } from '../../src';
import { UA, type FixtureName } from '../fixtures/user-agents';

const cases: [FixtureName, string | null, string | null][] = [
  ['windows7IE11', 'Windows', '7'],
  ['windows8IE10', 'Windows', '8'],
  ['macOldSafari', 'macOS', '10.14.6'],
  ['linuxFirefox', 'Linux', null],
  ['chromeOS', 'ChromeOS', '14541.0.0'],
  ['androidChromeGalaxyS25', 'Android', '15'],
  ['pixelChrome', 'Android', '14'],
  ['androidFirefox', 'Android', '14'],
  ['xiaomiMiui', 'Android', '12'],
  ['iphoneSafari', 'iOS', '17.5'],
  ['iphoneChrome', 'iOS', '17.5'],
  ['ipadSafari', 'iPadOS', '17.5'],
  ['windowsPhone', 'Windows Phone', '8.1'],
  ['kaiOS', 'KaiOS', '2.5'],
  ['samsungTizenTV', 'Tizen', '6.0'],
  ['lgWebOSTV', 'webOS', null],
  ['appleTV', 'tvOS', '17.0'],
  ['roku', 'Roku OS', '12.5'],
  ['operaMini', 'Symbian', null],
];

describe('operating system detection', () => {
  it.each(cases)('%s -> %s %s', (fixture, name, version) => {
    const { os } = parseUserAgent(UA[fixture]);
    expect(os.name).toBe(name);
    expect(os.version).toBe(version);
    expect(os.status).toBe('detected');
    expect(os.source).toBe('user-agent');
  });

  it('does not claim a Windows version from "Windows NT 10.0" (shared by 10 and 11)', () => {
    for (const ua of [UA.windowsChrome, UA.windowsEdge, UA.windowsFirefox]) {
      expect(parseUserAgent(ua).os).toMatchObject({ name: 'Windows', version: null, status: 'detected' });
    }
  });

  it('ignores the frozen macOS 10.15.7 / 10.15 version', () => {
    expect(parseUserAgent(UA.macSafari).os.version).toBeNull();
    expect(parseUserAgent(UA.macChrome).os.version).toBeNull();
    expect(parseUserAgent(UA.macFirefox).os.version).toBeNull();
  });

  it('ignores the frozen "Android 10; K" reduced User-Agent version', () => {
    expect(parseUserAgent(UA.androidChromeReduced).os).toMatchObject({ name: 'Android', version: null });
  });

  it('infers iOS 26+ from Safari when the UA reports the frozen iOS 18.6', () => {
    expect(parseUserAgent(UA.iphoneSafari26).os).toMatchObject({ name: 'iOS', version: '26.0', status: 'inferred' });
  });

  it('keeps Android ahead of Linux and Windows Phone ahead of Android/iOS', () => {
    expect(isAndroid(parseUserAgent(UA.pixelChrome))).toBe(true);
    expect(isLinux(parseUserAgent(UA.pixelChrome))).toBe(false);
    const wp = parseUserAgent(UA.windowsPhone);
    expect(isAndroid(wp)).toBe(false);
    expect(isIOS(wp)).toBe(false);
  });

  it('provides OS helpers with positive and negative results', () => {
    expect(isWindows(parseUserAgent(UA.windowsChrome))).toBe(true);
    expect(isWindows(parseUserAgent(UA.macChrome))).toBe(false);
    expect(isMacOS(parseUserAgent(UA.macSafari))).toBe(true);
    expect(isMacOS(parseUserAgent(UA.iphoneSafari))).toBe(false);
    expect(isIOS(parseUserAgent(UA.iphoneSafari))).toBe(true);
    expect(isIOS(parseUserAgent(UA.ipadSafari))).toBe(true);
    expect(isIPadOS(parseUserAgent(UA.ipadSafari))).toBe(true);
    expect(isIPadOS(parseUserAgent(UA.iphoneSafari))).toBe(false);
    expect(isChromeOS(parseUserAgent(UA.chromeOS))).toBe(true);
    expect(isLinux(parseUserAgent(UA.chromeOS))).toBe(false);
  });

  it('reports unknown OS for unidentifiable strings', () => {
    expect(parseUserAgent(UA.playStation5).os).toMatchObject({ name: null, status: 'unknown' });
  });
});

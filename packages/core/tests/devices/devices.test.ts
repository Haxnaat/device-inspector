import { describe, expect, it } from 'vitest';
import type { DeviceType } from '../../src';
import { getDeviceType, isConsole, isDesktop, isMobile, isTablet, isTV, isWearable, parseUserAgent } from '../../src';
import { UA, type FixtureName } from '../fixtures/user-agents';

type Row = [FixtureName, DeviceType, string | null, string | null, string | null];

// fixture, type, vendor, model, modelCode
const cases: Row[] = [
  // Desktop
  ['windowsChrome', 'desktop', null, null, null],
  ['windowsEdge', 'desktop', null, null, null],
  ['macChrome', 'desktop', 'Apple', null, null],
  ['linuxFirefox', 'desktop', null, null, null],
  ['chromeOS', 'desktop', null, null, null],

  // Mobile
  ['androidChromeGalaxyS25', 'mobile', 'Samsung', 'Galaxy S25', 'SM-S931B'],
  ['samsungInternet', 'mobile', 'Samsung', 'Galaxy S24 Ultra', 'SM-S928B'],
  ['galaxyFold6', 'mobile', 'Samsung', 'Galaxy Z Fold6', 'SM-F956B'],
  ['androidWebView', 'mobile', 'Samsung', 'Galaxy A54 5G', 'SM-A546B'],
  ['pixelChrome', 'mobile', 'Google', 'Pixel 8 Pro', 'Pixel 8 Pro'],
  ['redmi', 'mobile', 'Xiaomi', 'Redmi Note 12 Pro', 'Redmi Note 12 Pro'],
  ['xiaomiMiui', 'mobile', 'Xiaomi', '2201117TG', '2201117TG'],
  ['huawei', 'mobile', 'Huawei', 'ELS-NX9', 'ELS-NX9'],
  ['onePlus12', 'mobile', 'OnePlus', 'OnePlus 12', 'CPH2581'],
  ['onePlus7', 'mobile', 'OnePlus', 'GM1913', 'GM1913'],
  ['oppo', 'mobile', 'Oppo', 'CPH2493', 'CPH2493'],
  ['vivo', 'mobile', 'Vivo', 'V2250', 'V2250'],
  ['motorola', 'mobile', 'Motorola', 'moto g(60)', 'moto g(60)'],
  ['sonyXperia', 'mobile', 'Sony', 'XQ-DQ72', 'XQ-DQ72'],
  ['iphoneSafari', 'mobile', 'Apple', 'iPhone', null],
  ['iphoneChrome', 'mobile', 'Apple', 'iPhone', null],
  ['iphoneFacebook', 'mobile', 'Apple', 'iPhone', 'iPhone15,3'],
  ['windowsPhone', 'mobile', 'Nokia', 'Lumia 635', 'Lumia 635'],
  ['kaiOS', 'mobile', 'Nokia', 'Nokia 8110 4G', 'Nokia 8110 4G'],

  // Tablets
  ['ipadSafari', 'tablet', 'Apple', 'iPad', null],
  ['galaxyTabS9', 'tablet', 'Samsung', 'Galaxy Tab S9', 'SM-X710'],
  ['lenovoTab', 'tablet', 'Lenovo', 'Lenovo TB-X606F', 'Lenovo TB-X606F'],
  ['kindleFire', 'tablet', 'Amazon', 'KFTRWI', 'KFTRWI'],
  ['pixelTablet', 'tablet', 'Google', 'Pixel Tablet', 'Pixel Tablet'],
  ['firefoxAndroidTablet', 'tablet', null, null, null],

  // TVs
  ['samsungTizenTV', 'tv', 'Samsung', null, null],
  ['lgWebOSTV', 'tv', 'LG', null, null],
  ['fireTV', 'tv', 'Amazon', 'AFTKA', 'AFTKA'],
  ['chromecast', 'tv', 'Google', 'Chromecast', null],
  ['roku', 'tv', 'Roku', null, null],
  ['appleTV', 'tv', 'Apple', 'Apple TV', null],
  ['sonyBravia', 'tv', 'Sony', null, null],

  // Consoles
  ['playStation5', 'console', 'Sony', 'PlayStation 5', null],
  ['playStation4', 'console', 'Sony', 'PlayStation 4', null],
  ['xboxSeries', 'console', 'Microsoft', 'Xbox Series X|S', null],
  ['xboxOne', 'console', 'Microsoft', 'Xbox One', null],
  ['nintendoSwitch', 'console', 'Nintendo', 'Nintendo Switch', 'Nintendo Switch'],

  // XR / wearables
  ['metaQuest3', 'xr', 'Meta', 'Quest 3', 'Quest 3'],
  ['galaxyWatch', 'wearable', 'Samsung', 'SM-R890', 'SM-R890'],
];

describe('device detection', () => {
  it.each(cases)('%s -> %s / %s / %s', (fixture, type, vendor, model, modelCode) => {
    const info = parseUserAgent(UA[fixture]);
    expect(info.type).toBe(type);
    expect(info.device).toMatchObject({ type, vendor, model, modelCode });
  });

  it('never invents an iPhone model from the UA', () => {
    const { device } = parseUserAgent(UA.iphoneSafari);
    expect(device.model).toBe('iPhone');
    expect(device.modelCode).toBeNull();
  });

  it('does not report a model for Chrome reduced UAs ("Android 10; K")', () => {
    const info = parseUserAgent(UA.androidChromeReduced);
    expect(info.type).toBe('mobile');
    expect(info.device).toMatchObject({ vendor: null, model: null, modelCode: null });
  });

  it('keeps the raw model code when no verified marketing name exists', () => {
    expect(parseUserAgent(UA.xiaomiMiui).device.model).toBe('2201117TG');
  });

  it('marks shared model-code families as inferred', () => {
    expect(parseUserAgent(UA.oppo).device.status).toBe('inferred');
    expect(parseUserAgent(UA.huawei).device.status).toBe('inferred');
    expect(parseUserAgent(UA.onePlus12).device.status).toBe('detected');
  });

  it('infers tablets from Android UAs without a "Mobile" token', () => {
    const info = parseUserAgent(UA.androidTabletReduced);
    expect(info.type).toBe('tablet');
    expect(info.device.status).toBe('inferred');
    expect(info.detection.confidence).toBe('medium');
  });

  it('treats an explicit Firefox "Tablet" token as detected', () => {
    expect(parseUserAgent(UA.firefoxAndroidTablet).device.status).toBe('detected');
  });

  it('classifies an iPadOS desktop-mode UA as a desktop Mac when no touch signal is available', () => {
    const info = parseUserAgent(UA.ipadDesktopMode);
    expect(info.type).toBe('desktop');
    expect(info.device.status).toBe('inferred');
  });

  it('classifies Fire TV as a TV despite its "Mobile Safari" token', () => {
    expect(parseUserAgent(UA.fireTV).type).toBe('tv');
  });

  it('does not treat the CUBOT phone brand as a bot', () => {
    const info = parseUserAgent(UA.cubot);
    expect(info.isBot).toBe(false);
    expect(info.type).toBe('mobile');
  });

  describe('positive and negative classification helpers', () => {
    it('iPhone is mobile, not tablet or desktop', () => {
      const info = parseUserAgent(UA.iphoneSafari);
      expect([isMobile(info), isTablet(info), isDesktop(info), isTV(info)]).toEqual([true, false, false, false]);
    });

    it('iPad is tablet, not mobile or desktop', () => {
      const info = parseUserAgent(UA.ipadSafari);
      expect([isMobile(info), isTablet(info), isDesktop(info)]).toEqual([false, true, false]);
    });

    it('Windows Chrome is desktop only', () => {
      const info = parseUserAgent(UA.windowsChrome);
      expect([isMobile(info), isTablet(info), isDesktop(info), isConsole(info)]).toEqual([false, false, true, false]);
    });

    it('Xbox is a console, not a desktop, despite its Windows NT token', () => {
      const info = parseUserAgent(UA.xboxSeries);
      expect(isConsole(info)).toBe(true);
      expect(isDesktop(info)).toBe(false);
    });

    it('smart TV and wearable flags', () => {
      expect(isTV(parseUserAgent(UA.lgWebOSTV))).toBe(true);
      expect(isMobile(parseUserAgent(UA.lgWebOSTV))).toBe(false);
      expect(isWearable(parseUserAgent(UA.galaxyWatch))).toBe(true);
      expect(isMobile(parseUserAgent(UA.galaxyWatch))).toBe(false);
      expect(getDeviceType(parseUserAgent(UA.metaQuest3))).toBe('xr');
    });
  });
});

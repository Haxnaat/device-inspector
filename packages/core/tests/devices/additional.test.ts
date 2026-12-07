import { describe, expect, it } from 'vitest';
import { parseUserAgent } from '../../src';

/** Additional real-world fixtures backing the platforms listed in the README. */
describe('additional platforms', () => {
  it('Edge on Android (reduced UA)', () => {
    const info = parseUserAgent(
      'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.0.0',
    );
    expect(info).toMatchObject({ type: 'mobile', browser: { name: 'Edge', version: '131.0.0.0', engine: 'Blink' }, os: { name: 'Android' } });
  });

  it('HarmonyOS on a Huawei phone', () => {
    const info = parseUserAgent(
      'Mozilla/5.0 (Linux; Android 12; HarmonyOS; ANA-AN00; HMSCore 6.6.0.352) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/99.0.4844.88 HuaweiBrowser/13.0.5.303 Mobile Safari/537.36',
    );
    expect(info).toMatchObject({
      type: 'mobile',
      os: { name: 'HarmonyOS' },
      browser: { name: 'Huawei Browser' },
      device: { vendor: 'Huawei', modelCode: 'ANA-AN00', status: 'inferred' },
    });
  });

  it('BlackBerry 10', () => {
    const info = parseUserAgent(
      'Mozilla/5.0 (BB10; Touch) AppleWebKit/537.35+ (KHTML, like Gecko) Version/10.3.3.2205 Mobile Safari/537.35+',
    );
    expect(info).toMatchObject({
      type: 'mobile',
      os: { name: 'BlackBerry OS', version: '10.3.3.2205' },
      browser: { name: 'BlackBerry Browser', engine: 'WebKit' },
    });
  });

  it('FreeBSD desktop', () => {
    const info = parseUserAgent('Mozilla/5.0 (X11; FreeBSD amd64; rv:133.0) Gecko/20100101 Firefox/133.0');
    expect(info).toMatchObject({ type: 'desktop', os: { name: 'FreeBSD' }, browser: { name: 'Firefox' }, cpu: { architecture: 'x64' } });
  });

  it('Nintendo 3DS', () => {
    const info = parseUserAgent('Mozilla/5.0 (Nintendo 3DS; U; ; en) Version/1.7412.EU');
    expect(info).toMatchObject({ type: 'console', device: { vendor: 'Nintendo', model: 'Nintendo 3DS' } });
  });

  it.each([
    ['RMX3630', 'Realme'],
    ['LM-G900', 'LG'],
    ['ASUS_AI2302', 'Asus'],
    ['HTC U12+', 'HTC'],
    ['Nokia G21', 'Nokia'],
    ['ZTE Blade A71', 'ZTE'],
  ])('Android model %s -> %s', (model, vendor) => {
    const info = parseUserAgent(
      `Mozilla/5.0 (Linux; Android 13; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`,
    );
    expect(info.type).toBe('mobile');
    expect(info.device).toMatchObject({ vendor, modelCode: model });
  });

  it('ARM64 Linux desktop', () => {
    expect(parseUserAgent('Mozilla/5.0 (X11; Linux aarch64; rv:133.0) Gecko/20100101 Firefox/133.0').cpu.architecture).toBe('arm64');
  });
});

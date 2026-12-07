import { describe, expect, it } from 'vitest';
import { parseUserAgent } from '../../src';
import {
  isGreaseBrand,
  normalizePlatform,
  normalizeVersion,
  trimZeroSegments,
  windowsVersionFromHints,
} from '../../src/core/normalizer';

describe('normalizer', () => {
  it('normalises underscore versions', () => {
    expect(normalizeVersion('17_5_1')).toBe('17.5.1');
    expect(normalizeVersion('33.0.0.')).toBe('33.0.0');
    expect(normalizeVersion('abc')).toBeNull();
    expect(normalizeVersion(undefined)).toBeNull();
  });

  it('trims trailing zero segments', () => {
    expect(trimZeroSegments('14.0.0')).toBe('14');
    expect(trimZeroSegments('14.5.0')).toBe('14.5');
    expect(trimZeroSegments('0.0.0')).toBe('0');
  });

  it('maps Windows platformVersion hints', () => {
    expect(windowsVersionFromHints('15.0.0')).toBe('11');
    expect(windowsVersionFromHints('13.0.0')).toBe('11');
    expect(windowsVersionFromHints('10.0.0')).toBe('10');
    expect(windowsVersionFromHints('0.3.0')).toBe('8.1');
    expect(windowsVersionFromHints('0.2.0')).toBe('8');
    expect(windowsVersionFromHints('0.1.0')).toBe('7');
    expect(windowsVersionFromHints('0.0.0')).toBeNull();
    expect(windowsVersionFromHints('')).toBeNull();
  });

  it('normalises Client Hints platform names', () => {
    expect(normalizePlatform('Chrome OS')).toBe('ChromeOS');
    expect(normalizePlatform('macOS')).toBe('macOS');
    expect(normalizePlatform('Unknown')).toBeNull();
    expect(normalizePlatform('')).toBeNull();
    expect(normalizePlatform('Haiku')).toBe('Haiku');
  });

  it('recognises GREASE brands', () => {
    expect(isGreaseBrand('Not_A Brand')).toBe(true);
    expect(isGreaseBrand('Not)A;Brand')).toBe(true);
    expect(isGreaseBrand('Not/A)Brand')).toBe(true);
    expect(isGreaseBrand('Google Chrome')).toBe(false);
  });
});

describe('generic smart TV tokens', () => {
  it('uses the Android model token for unbranded Android TVs', () => {
    const info = parseUserAgent(
      'Mozilla/5.0 (Linux; Android 11; MiTV-MOOQ0 Build/RTT2.211108.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.230 Mobile Safari/537.36 Android TV',
    );
    expect(info.type).toBe('tv');
    expect(info.device.modelCode).toBe('MiTV-MOOQ0');
  });

  it('classifies HbbTV sets as TVs without inventing a vendor', () => {
    const info = parseUserAgent('Mozilla/5.0 (Linux armv7l) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0 Safari/537.36 HbbTV/1.5.1 (+DRM; Vestel; MB130; 3.47.4.1; ;) SmartTvA/3.0.0');
    expect(info.type).toBe('tv');
    expect(info.device.vendor).toBeNull();
  });
});

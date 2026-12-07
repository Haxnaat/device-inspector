import type { DeviceType } from '../../types';

export interface SpecialDeviceRule {
  readonly pattern: RegExp;
  readonly type: DeviceType;
  readonly vendor: string | null;
  /** Fixed model name, or `true` to use the first capture group. */
  readonly model?: string | true;
}

/** Devices identified by distinctive UA tokens rather than by a model code. */
export const SPECIAL_DEVICE_RULES: readonly SpecialDeviceRule[] = [
  // Consoles
  { pattern: /\bPlayStation 5\b|\bPS5\b/, type: 'console', vendor: 'Sony', model: 'PlayStation 5' },
  { pattern: /\bPlayStation 4\b|\bPS4\b/, type: 'console', vendor: 'Sony', model: 'PlayStation 4' },
  { pattern: /\bPLAYSTATION 3\b/i, type: 'console', vendor: 'Sony', model: 'PlayStation 3' },
  { pattern: /\bPlayStation Vita\b/, type: 'console', vendor: 'Sony', model: 'PlayStation Vita' },
  // Series X and Series S both report "Xbox Series X".
  { pattern: /\bXbox Series X\b/, type: 'console', vendor: 'Microsoft', model: 'Xbox Series X|S' },
  { pattern: /\bXbox One\b/, type: 'console', vendor: 'Microsoft', model: 'Xbox One' },
  { pattern: /\bXbox\b/, type: 'console', vendor: 'Microsoft', model: 'Xbox' },
  { pattern: /\b(Nintendo (?:Switch|WiiU|Wii|3DS))\b/, type: 'console', vendor: 'Nintendo', model: true },

  // XR headsets
  { pattern: /\b(Quest(?: \d| Pro)?)\b.*\bOculusBrowser\b|\bOculusBrowser\b.*\b(Quest(?: \d| Pro)?)\b/, type: 'xr', vendor: 'Meta', model: true },
  { pattern: /\bOculusBrowser\b/, type: 'xr', vendor: 'Meta' },
  { pattern: /\bPico (?:Neo ?\d|\d)\b|\bPICO 4\b/i, type: 'xr', vendor: 'Pico' },

  // Smart TVs and streaming devices
  { pattern: /\bSMART-TV\b.*\bTizen\b|\bTizen\b.*\bTV\b/i, type: 'tv', vendor: 'Samsung' },
  { pattern: /\bWeb0S\b|\bwebOS\.TV\b|\bNetCast\b|\bLG Browser\b/i, type: 'tv', vendor: 'LG' },
  { pattern: /\bRoku\b/, type: 'tv', vendor: 'Roku' },
  { pattern: /\bApple ?TV(?![a-z])/, type: 'tv', vendor: 'Apple', model: 'Apple TV' },
  { pattern: /\bCrKey\//, type: 'tv', vendor: 'Google', model: 'Chromecast' },
  { pattern: /\b(AFT[A-Z0-9]{1,6})\b/, type: 'tv', vendor: 'Amazon', model: true },
  { pattern: /\bBRAVIA\b/, type: 'tv', vendor: 'Sony' },
  { pattern: /\bPhilipsTV\b|\bNETTV\//, type: 'tv', vendor: 'Philips' },
  { pattern: /\bVIDAA\b|\bHisense\b.*\bTV\b/i, type: 'tv', vendor: 'Hisense' },
  {
    pattern: /\bAndroid ?TV\b|\bGoogle ?TV\b|\bSmart-?TV\b|\bSMARTTV\b|\bHbbTV\b|\bLarge Screen\b|\bTV Safari\b|\bCE-HTML\b|\bViera\b|\bAQUOS\b|; TV\b/i,
    type: 'tv',
    vendor: null,
  },

  // Wearables
  { pattern: /\bwatchOS\b|\bWatch ?OS\b|\bAppleWatch\b/i, type: 'wearable', vendor: 'Apple', model: 'Apple Watch' },
  { pattern: /\bPixel Watch\b/, type: 'wearable', vendor: 'Google', model: 'Pixel Watch' },
  { pattern: /\b(SM-R[89]\d{2}[A-Z]?)\b/, type: 'wearable', vendor: 'Samsung', model: true },
  { pattern: /\bWear ?OS\b/i, type: 'wearable', vendor: null },
];

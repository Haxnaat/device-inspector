import type { DeviceType } from '../types';
import { lookupModel } from './rules/models';
import { SPECIAL_DEVICE_RULES } from './rules/special-devices';
import { matchVendor } from './rules/vendors';

export interface ParsedDevice {
  /** Type implied by an explicit device token, or `null` to defer to the classifier. */
  readonly type: DeviceType | null;
  readonly vendor: string | null;
  readonly model: string | null;
  readonly modelCode: string | null;
  /** True when vendor or model were derived from a shared naming scheme. */
  readonly inferred: boolean;
}

const EMPTY: ParsedDevice = { type: null, vendor: null, model: null, modelCode: null, inferred: false };

/** Tokens inside the Android parenthesis that are not model names. */
const NON_MODEL_TOKEN =
  /^(?:Linux(?: [\w.-]+)?|U|I|N|Mobile|Tablet|TV|wv|K|Android(?:[ /-][\d.]+)?|rv:.*|HarmonyOS.*|OpenHarmony.*|HMSCore.*|arm(?:64|v\w+)?|aarch64|x86(?:_64)?|i686|Mobile VR|VR|SmartTV|Android TV|X11|Quest.*|Ubuntu|Touch)$/i;
const LOCALE_TOKEN = /^[a-z]{2,3}(?:[-_][a-zA-Z]{2,4})?$/;

/** Extracts the model token from `(Linux; Android 14; SM-S931B Build/UP1A...)`. */
export function extractAndroidModel(ua: string): string | null {
  // Allows one level of nesting for models like "moto g(60)".
  const paren = /\(((?:[^()]|\([^()]*\))*?\b(?:Android|HarmonyOS)\b(?:[^()]|\([^()]*\))*)\)/i.exec(ua)?.[1];
  if (!paren) return null;
  for (const raw of paren.split(';')) {
    const token = raw
      .replace(/\s+(?:Build|MIUI|HMSCore)\/.*$/i, '')
      .replace(/\s+Build$/i, '')
      .trim();
    if (!token || NON_MODEL_TOKEN.test(token) || LOCALE_TOKEN.test(token)) continue;
    return token;
  }
  return null;
}

const TABLET_MODEL =
  /^(?:SAMSUNG )?(?:SM-[TXP]\d|GT-(?:P\d|N8\d))|\bPixel (?:Tablet|C)\b|\bNexus (?:7|9|10)\b|^KF[A-Z]{2,6}\b|\bKindle\b|^(?:Lenovo )?(?:TB-?[A-Z0-9]|YT-)|\bLenovo Tab\b|\b(?:Mi|Redmi|Xiaomi|OPPO|vivo|OnePlus|Honor|realme|HUAWEI) ?Pad\b|\bMatePad\b|\bMediaPad\b|\bGalaxy Tab\b|\bXperia Tablet\b/i;

function fromModelToken(token: string, typeHint: DeviceType | null): ParsedDevice {
  const code = token.replace(/^SAMSUNG[- ]/i, '').trim();
  const known = lookupModel(code);
  const vendorMatch = known ? { vendor: known.vendor, inferred: false } : matchVendor(token);
  return {
    type: typeHint ?? (TABLET_MODEL.test(token) ? 'tablet' : null),
    vendor: vendorMatch?.vendor ?? null,
    model: known?.name ?? code,
    modelCode: code,
    inferred: vendorMatch?.inferred ?? false,
  };
}

function parseSpecialDevice(ua: string): ParsedDevice | null {
  for (const rule of SPECIAL_DEVICE_RULES) {
    const m = rule.pattern.exec(ua);
    if (!m) continue;
    const captured = m.slice(1).find((g) => g !== undefined) ?? null;
    let model: string | null = rule.model === true ? captured : (rule.model ?? null);
    let vendor = rule.vendor;
    let modelCode: string | null = rule.model === true ? captured : null;

    // Generic Android TVs and watches: use the model token when present.
    if (!vendor) {
      const token = extractAndroidModel(ua);
      if (token) {
        const fromToken = fromModelToken(token, rule.type);
        vendor = fromToken.vendor;
        model = fromToken.model;
        modelCode = fromToken.modelCode;
      }
    }
    return { type: rule.type, vendor, model, modelCode, inferred: false };
  }
  return null;
}

function parseApple(ua: string): ParsedDevice | null {
  const fbDevice = /\bFBDV\/(i(?:Phone|Pad|Pod)\d+,\d+)/.exec(ua)?.[1] ?? null;
  if (/\biPad\b/.test(ua)) return { type: 'tablet', vendor: 'Apple', model: 'iPad', modelCode: fbDevice, inferred: false };
  if (/\biPod\b/.test(ua)) return { type: 'mobile', vendor: 'Apple', model: 'iPod touch', modelCode: fbDevice, inferred: false };
  if (/\biPhone\b/.test(ua)) return { type: 'mobile', vendor: 'Apple', model: 'iPhone', modelCode: fbDevice, inferred: false };
  // Desktop type is decided by the classifier because iPadOS can masquerade as a Mac.
  if (/\bMacintosh\b/.test(ua)) return { type: null, vendor: 'Apple', model: null, modelCode: null, inferred: false };
  return null;
}

function parseWindowsPhone(ua: string): ParsedDevice | null {
  if (!/\bWindows Phone\b/i.test(ua)) return null;
  const m = /\b(NOKIA|Microsoft|HTC|SAMSUNG|LG|HUAWEI)\s*;\s*([^;)]+)/i.exec(ua);
  const vendorRaw = m?.[1]?.toLowerCase();
  const vendor =
    vendorRaw === 'nokia' ? 'Nokia' : vendorRaw === 'microsoft' ? 'Microsoft' : vendorRaw ? matchVendor(m?.[1] ?? '')?.vendor ?? null : null;
  const model = m?.[2]?.trim() ?? null;
  return { type: 'mobile', vendor, model, modelCode: model, inferred: false };
}

export function parseDevice(ua: string): ParsedDevice {
  const special = parseSpecialDevice(ua);
  if (special) return special;

  const windowsPhone = parseWindowsPhone(ua);
  if (windowsPhone) return windowsPhone;

  const apple = parseApple(ua);
  if (apple) return apple;

  if (/\bKAIOS\b/i.test(ua)) {
    const nokia = /\b(Nokia [\w ]+?)(?:\)|;)/.exec(ua)?.[1] ?? null;
    return { type: 'mobile', vendor: nokia ? 'Nokia' : null, model: nokia, modelCode: nokia, inferred: false };
  }

  const token = extractAndroidModel(ua);
  if (token) return fromModelToken(token, null);

  return EMPTY;
}

/** Parses a bare model code such as the `Sec-CH-UA-Model` hint. */
export function parseModelCode(code: string): ParsedDevice {
  const trimmed = code.trim();
  if (!trimmed) return EMPTY;
  return fromModelToken(trimmed, null);
}

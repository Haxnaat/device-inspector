export interface VendorRule {
  readonly pattern: RegExp;
  readonly vendor: string;
  /** Set when the model-code family is shared with other brands. */
  readonly inferred?: boolean;
}

/**
 * Matched against an Android/HarmonyOS model token, e.g. `"SM-S931B"`,
 * `"Pixel 9 Pro"`, `"2201117TG"`. Ordered by specificity.
 */
export const VENDOR_RULES: readonly VendorRule[] = [
  { pattern: /^(?:SAMSUNG\b|Galaxy\b)/i, vendor: 'Samsung' },
  { pattern: /^(?:SM|GT|SCH|SGH|SHV|SPH|SHW)-[A-Z0-9]/, vendor: 'Samsung' },
  { pattern: /^(?:Pixel|Nexus)\b/, vendor: 'Google' },
  { pattern: /^(?:Xiaomi|Redmi|POCO|Mi(?:\s|$)|MI(?:\s|$)|MIX\b)/i, vendor: 'Xiaomi' },
  // Xiaomi / Redmi / POCO numeric codes such as 2201117TG, 23049PCD8G, M2101K6G.
  { pattern: /^(?:M?2\d{3}[A-Z0-9]{3,}|2\d{4}[A-Z0-9]{3,})$/, vendor: 'Xiaomi', inferred: true },
  { pattern: /^HUAWEI\b/i, vendor: 'Huawei' },
  { pattern: /^HONOR\b/i, vendor: 'Honor' },
  // Three-letter Huawei codes (VOG-L29, ELS-NX9, ANA-AN00). Honor used the same scheme.
  { pattern: /^[A-Z]{3}\d?-(?:[A-Z]{1,2}\d{1,2}[A-Z]?|AN\d{2}|AL\d{2}|TL\d{2})$/, vendor: 'Huawei', inferred: true },
  { pattern: /^ONEPLUS\b/i, vendor: 'OnePlus' },
  { pattern: /^(?:GM|HD|IN|KB|LE|NE|AC|BE|DN|EB)\d{4}$/, vendor: 'OnePlus' },
  { pattern: /^OPPO\b/i, vendor: 'Oppo' },
  // CPH codes are used by Oppo and, since 2022, OnePlus.
  { pattern: /^CPH\d{4}$/, vendor: 'Oppo', inferred: true },
  { pattern: /^P[A-Z]{3}\d{2}$/, vendor: 'Oppo', inferred: true },
  { pattern: /^(?:RMX\d{4}|realme\b)/i, vendor: 'Realme' },
  { pattern: /^vivo\b/i, vendor: 'Vivo' },
  { pattern: /^(?:V\d{4}[A-Z]{0,2}|I\d{4})$/, vendor: 'Vivo' },
  { pattern: /^(?:moto|motorola)\b/i, vendor: 'Motorola' },
  { pattern: /^XT\d{4}/, vendor: 'Motorola' },
  { pattern: /^Xperia\b/i, vendor: 'Sony' },
  { pattern: /^(?:SO-\d{2}[A-Z]|SO[GV]\d{2}|XQ-[A-Z]{2}\d{2}|[CDEFGH]\d{4})$/, vendor: 'Sony' },
  { pattern: /^(?:Lumia\b|Surface Duo\b|Microsoft\b)/i, vendor: 'Microsoft' },
  { pattern: /^(?:LG[-_ ]?[A-Z0-9]|LM-[A-Z0-9])/, vendor: 'LG' },
  { pattern: /^(?:Nokia\b|TA-\d{4}$)/i, vendor: 'Nokia' },
  { pattern: /^(?:KF[A-Z]{2,6}|Kindle\b|AFT[A-Z0-9]+)/, vendor: 'Amazon' },
  { pattern: /^(?:Lenovo\b|TB-?[A-Z0-9]|YT-[A-Z0-9])/i, vendor: 'Lenovo' },
  { pattern: /^HTC\b/i, vendor: 'HTC' },
  { pattern: /^(?:ASUS|ZenFone|ROG Phone)/i, vendor: 'Asus' },
  { pattern: /^(?:ZTE\b|Blade\b)/i, vendor: 'ZTE' },
  { pattern: /^TECNO\b/i, vendor: 'Tecno' },
  { pattern: /^Infinix\b/i, vendor: 'Infinix' },
  { pattern: /^Nothing\b/i, vendor: 'Nothing' },
  { pattern: /^Quest\b/, vendor: 'Meta' },
];

export function matchVendor(model: string): { vendor: string; inferred: boolean } | null {
  for (const rule of VENDOR_RULES) {
    if (rule.pattern.test(model)) return { vendor: rule.vendor, inferred: rule.inferred === true };
  }
  return null;
}

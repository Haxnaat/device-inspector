/**
 * Marketing names for model codes that are unambiguous. Samsung codes are
 * keyed without the regional suffix (`SM-S931B` -> `SM-S931`).
 *
 * Only add entries that can be verified; unknown codes are reported verbatim.
 */
const SAMSUNG_MODELS: Readonly<Record<string, string>> = {
  'SM-S931': 'Galaxy S25',
  'SM-S936': 'Galaxy S25+',
  'SM-S938': 'Galaxy S25 Ultra',
  'SM-S921': 'Galaxy S24',
  'SM-S926': 'Galaxy S24+',
  'SM-S928': 'Galaxy S24 Ultra',
  'SM-S911': 'Galaxy S23',
  'SM-S916': 'Galaxy S23+',
  'SM-S918': 'Galaxy S23 Ultra',
  'SM-S901': 'Galaxy S22',
  'SM-S906': 'Galaxy S22+',
  'SM-S908': 'Galaxy S22 Ultra',
  'SM-G991': 'Galaxy S21',
  'SM-G996': 'Galaxy S21+',
  'SM-G998': 'Galaxy S21 Ultra',
  'SM-F956': 'Galaxy Z Fold6',
  'SM-F741': 'Galaxy Z Flip6',
  'SM-F946': 'Galaxy Z Fold5',
  'SM-F731': 'Galaxy Z Flip5',
  'SM-F936': 'Galaxy Z Fold4',
  'SM-F721': 'Galaxy Z Flip4',
  'SM-A546': 'Galaxy A54 5G',
  'SM-A556': 'Galaxy A55 5G',
  'SM-A346': 'Galaxy A34 5G',
  'SM-X710': 'Galaxy Tab S9',
  'SM-X716': 'Galaxy Tab S9',
  'SM-X810': 'Galaxy Tab S9+',
  'SM-X816': 'Galaxy Tab S9+',
  'SM-X910': 'Galaxy Tab S9 Ultra',
  'SM-X916': 'Galaxy Tab S9 Ultra',
  'SM-X700': 'Galaxy Tab S8',
  'SM-X800': 'Galaxy Tab S8+',
  'SM-X900': 'Galaxy Tab S8 Ultra',
};

const ONEPLUS_MODELS: Readonly<Record<string, string>> = {
  CPH2447: 'OnePlus 11',
  CPH2449: 'OnePlus 11',
  CPH2573: 'OnePlus 12',
  CPH2581: 'OnePlus 12',
};

export interface KnownModel {
  readonly vendor: string;
  readonly name: string;
}

export function lookupModel(code: string): KnownModel | null {
  const samsung = /^SM-[A-Z]\d{3}/.exec(code)?.[0];
  if (samsung && SAMSUNG_MODELS[samsung]) return { vendor: 'Samsung', name: SAMSUNG_MODELS[samsung] };
  const oneplus = ONEPLUS_MODELS[code];
  if (oneplus) return { vendor: 'OnePlus', name: oneplus };
  return null;
}

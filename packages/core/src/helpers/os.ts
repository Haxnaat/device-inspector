import type { DeviceInfo, OSInfo } from '../types';
import { current } from './current';

const osIs =
  (...names: string[]) =>
  (info?: DeviceInfo): boolean => {
    const name = current(info).os.name;
    return name !== null && names.includes(name);
  };

export const isAndroid = /* @__PURE__ */ osIs('Android');
/** True for iOS and iPadOS (including iPads detected through touch support). */
export const isIOS = /* @__PURE__ */ osIs('iOS', 'iPadOS');
export const isIPadOS = /* @__PURE__ */ osIs('iPadOS');
export const isWindows = /* @__PURE__ */ osIs('Windows');
export const isMacOS = /* @__PURE__ */ osIs('macOS');
export const isLinux = /* @__PURE__ */ osIs('Linux');
export const isChromeOS = /* @__PURE__ */ osIs('ChromeOS');

export const getOS = (info?: DeviceInfo): OSInfo => current(info).os;

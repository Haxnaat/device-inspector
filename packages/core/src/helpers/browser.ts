import type { BrowserInfo, DeviceInfo } from '../types';
import { current } from './current';

const browserIs =
  (name: string) =>
  (info?: DeviceInfo): boolean =>
    current(info).browser.name === name;

/** Google Chrome only. Other Chromium browsers (Edge, Opera, Samsung Internet) return `false`. */
export const isChrome = /* @__PURE__ */ browserIs('Chrome');
export const isFirefox = /* @__PURE__ */ browserIs('Firefox');
export const isSafari = /* @__PURE__ */ browserIs('Safari');
export const isEdge = /* @__PURE__ */ browserIs('Edge');
export const isOpera = /* @__PURE__ */ browserIs('Opera');
export const isSamsungInternet = /* @__PURE__ */ browserIs('Samsung Internet');

/** True for any browser using the Chromium (Blink) engine. */
export const isChromium = (info?: DeviceInfo): boolean => current(info).browser.engine === 'Blink';

export const getBrowser = (info?: DeviceInfo): BrowserInfo => current(info).browser;

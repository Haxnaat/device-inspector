import { getWindow, matchMedia, safe } from '../adapters/browser';
import type { Orientation, ScreenInfo } from '../types';

export const UNAVAILABLE_SCREEN: ScreenInfo = /* @__PURE__ */ Object.freeze({
  width: null,
  height: null,
  availWidth: null,
  availHeight: null,
  viewportWidth: null,
  viewportHeight: null,
  pixelRatio: null,
  orientation: null,
  status: 'unavailable',
  source: null,
});

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

function readOrientation(win: Window, width: number | null, height: number | null): Orientation | null {
  const type = safe(() => win.screen?.orientation?.type, undefined);
  if (typeof type === 'string') {
    if (type.startsWith('portrait')) return 'portrait';
    if (type.startsWith('landscape')) return 'landscape';
  }
  const portrait = matchMedia('(orientation: portrait)');
  if (portrait !== null) return portrait ? 'portrait' : 'landscape';
  if (width !== null && height !== null && width > 0 && height > 0) return height >= width ? 'portrait' : 'landscape';
  return null;
}

/** Reads screen and viewport metrics. Always fresh; never cached. */
export function readScreen(): ScreenInfo {
  const win = getWindow();
  if (!win) return UNAVAILABLE_SCREEN;

  return safe((): ScreenInfo => {
    const screen = safe(() => win.screen, undefined);
    const width = num(screen?.width);
    const height = num(screen?.height);
    const viewportWidth = num(win.innerWidth);
    const viewportHeight = num(win.innerHeight);
    const info: ScreenInfo = {
      width,
      height,
      availWidth: num(screen?.availWidth),
      availHeight: num(screen?.availHeight),
      viewportWidth,
      viewportHeight,
      pixelRatio: num(win.devicePixelRatio),
      orientation: readOrientation(win, viewportWidth ?? width, viewportHeight ?? height),
      status: width === null && viewportWidth === null ? 'unknown' : 'detected',
      source: 'browser-api',
    };
    return Object.freeze(info);
  }, UNAVAILABLE_SCREEN);
}

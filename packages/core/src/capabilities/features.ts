import { getMaxTouchPoints, getNavigator, getWindow, safe } from '../adapters/browser';
import type { Capabilities } from '../types';
import { detectTouch } from './touch';

export const UNAVAILABLE_CAPABILITIES: Capabilities = /* @__PURE__ */ Object.freeze({
  touch: null,
  maxTouchPoints: null,
  pointerEvents: null,
  localStorage: null,
  sessionStorage: null,
  cookies: null,
  webGL: null,
  webWorkers: null,
  serviceWorkers: null,
  webAssembly: null,
  webRTC: null,
  geolocation: null,
  notifications: null,
  screenOrientation: null,
});

const PROBE_KEY = '__device_inspector_probe__';

/** Storage access throws in sandboxed iframes and some private modes, so probe it. */
function probeStorage(win: Window, kind: 'localStorage' | 'sessionStorage'): boolean {
  return safe(() => {
    const storage = win[kind];
    if (!storage) return false;
    storage.setItem(PROBE_KEY, PROBE_KEY);
    storage.removeItem(PROBE_KEY);
    return true;
  }, false);
}

/** Creates (and immediately releases) a WebGL context. No renderer info is read. */
function probeWebGL(win: Window): boolean {
  return safe(() => {
    const canvas = win.document.createElement('canvas');
    const gl = (canvas.getContext('webgl') ?? canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    safe(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), undefined);
    return true;
  }, false);
}

const isFn = (v: unknown): boolean => typeof v === 'function';

/** Probes browser feature availability. Returns all `null` outside a browser. */
export function detectCapabilities(): Capabilities {
  const win = getWindow();
  if (!win) return UNAVAILABLE_CAPABILITIES;
  const nav = getNavigator();
  const glob = globalThis as Record<string, unknown>;

  return Object.freeze({
    touch: detectTouch(),
    maxTouchPoints: getMaxTouchPoints(),
    pointerEvents: safe(() => isFn(glob['PointerEvent']), false),
    localStorage: probeStorage(win, 'localStorage'),
    sessionStorage: probeStorage(win, 'sessionStorage'),
    cookies: safe(() => (typeof nav?.cookieEnabled === 'boolean' ? nav.cookieEnabled : null), null),
    webGL: probeWebGL(win),
    webWorkers: safe(() => isFn(glob['Worker']), false),
    serviceWorkers: safe(() => !!nav && 'serviceWorker' in nav && !!nav.serviceWorker, false),
    webAssembly: safe(() => {
      const wasm = glob['WebAssembly'] as { instantiate?: unknown } | undefined;
      return typeof wasm === 'object' && isFn(wasm.instantiate);
    }, false),
    webRTC: safe(() => isFn(glob['RTCPeerConnection']) || isFn(glob['webkitRTCPeerConnection']), false),
    geolocation: safe(() => !!nav && 'geolocation' in nav, false),
    notifications: safe(() => isFn(glob['Notification']), false),
    screenOrientation: safe(() => !!win.screen && 'orientation' in win.screen && !!win.screen.orientation, false),
  });
}

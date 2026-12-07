import { getMaxTouchPoints, getWindow, safe } from '../adapters/browser';

/** Touch input support, or `null` outside a browser. A touch screen does not imply a mobile device. */
export function detectTouch(): boolean | null {
  const win = getWindow();
  if (!win) return null;
  const points = getMaxTouchPoints();
  if (points !== null) return points > 0;
  // Older browsers without maxTouchPoints.
  return safe(() => 'ontouchstart' in win, false);
}

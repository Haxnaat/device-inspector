import { detectDevice } from '../core/detector';
import type { DeviceInfo } from '../types';

/** Uses the given result, or the cached detection of the current environment. */
export function current(info?: DeviceInfo): DeviceInfo {
  return info ?? detectDevice({ includeScreen: false, includeCapabilities: false });
}

import type { DeviceDetails, DeviceInfo, DeviceType } from '../types';
import { current } from './current';

/*
 * Every helper accepts an optional `DeviceInfo` (e.g. from `detectFromRequest`)
 * and otherwise inspects the current environment.
 */

export const isMobile = (info?: DeviceInfo): boolean => current(info).isMobile;
export const isTablet = (info?: DeviceInfo): boolean => current(info).isTablet;
export const isDesktop = (info?: DeviceInfo): boolean => current(info).isDesktop;
export const isTV = (info?: DeviceInfo): boolean => current(info).isTV;
export const isConsole = (info?: DeviceInfo): boolean => current(info).isConsole;
export const isWearable = (info?: DeviceInfo): boolean => current(info).isWearable;
export const isBot = (info?: DeviceInfo): boolean => current(info).isBot;

export const getDevice = (info?: DeviceInfo): DeviceDetails => current(info).device;
export const getDeviceType = (info?: DeviceInfo): DeviceType => current(info).type;

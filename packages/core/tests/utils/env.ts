import { vi, type Mock } from 'vitest';

export interface FakeUAData {
  brands?: { brand: string; version: string }[];
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<Record<string, unknown>>;
}

export interface BrowserStubOptions {
  userAgent?: string;
  maxTouchPoints?: number;
  userAgentData?: FakeUAData;
  screen?: Partial<{ width: number; height: number; availWidth: number; availHeight: number; orientation: { type: string } }>;
  innerWidth?: number;
  innerHeight?: number;
  devicePixelRatio?: number;
  storageThrows?: boolean;
  webGL?: boolean;
  cookieEnabled?: boolean;
  navigatorExtras?: Record<string, unknown>;
}

function createStorage(throws: boolean): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => {
      if (throws) throw new DOMException('QuotaExceededError');
      data.set(k, v);
    },
  };
}

export interface StubbedBrowser {
  win: {
    document: StubbedBrowser['document'];
    screen: Record<string, unknown>;
    innerWidth: number;
    innerHeight: number;
    devicePixelRatio: number;
    localStorage: Storage;
    sessionStorage: Storage;
    matchMedia: unknown;
  };
  navigator: { userAgent: string; maxTouchPoints: number; cookieEnabled: boolean; userAgentData: FakeUAData | undefined };
  document: { createElement: Mock };
  loseContext: Mock;
}

/** Installs a minimal, fully controlled browser environment on `globalThis`. */
export function stubBrowser(options: BrowserStubOptions = {}): StubbedBrowser {
  const loseContext = vi.fn();
  const document = {
    createElement: vi.fn(() => ({
      getContext: vi.fn(() =>
        options.webGL ? { getExtension: () => ({ loseContext }) } : null,
      ),
    })),
  };
  const screen = {
    width: 1920,
    height: 1080,
    availWidth: 1920,
    availHeight: 1040,
    ...options.screen,
  };
  const win = {
    document,
    screen,
    innerWidth: options.innerWidth ?? 1280,
    innerHeight: options.innerHeight ?? 720,
    devicePixelRatio: options.devicePixelRatio ?? 1,
    localStorage: createStorage(options.storageThrows ?? false),
    sessionStorage: createStorage(options.storageThrows ?? false),
    matchMedia: undefined as unknown,
  };
  const navigator = {
    userAgent: options.userAgent ?? '',
    maxTouchPoints: options.maxTouchPoints ?? 0,
    cookieEnabled: options.cookieEnabled ?? true,
    userAgentData: options.userAgentData,
    ...options.navigatorExtras,
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', document);
  vi.stubGlobal('navigator', navigator);
  return { win, navigator, document, loseContext };
}

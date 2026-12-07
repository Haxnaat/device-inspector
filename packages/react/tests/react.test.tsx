import { act, render, renderHook, screen } from '@testing-library/react';
import { clearCache, parseUserAgent } from 'device-inspector';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeviceProvider, useDevice, useDeviceAsync, useDeviceContext } from '../src';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function setUserAgent(ua: string) {
  Object.defineProperty(window.navigator, 'userAgent', { value: ua, configurable: true });
}

beforeEach(() => {
  setUserAgent(IPHONE);
  clearCache();
});
afterEach(() => clearCache());

describe('useDevice', () => {
  it('returns the current device on the client', () => {
    const { result } = renderHook(() => useDevice());
    expect(result.current.type).toBe('mobile');
    expect(result.current.browser.name).toBe('Safari');
    expect(result.current.screen.status).toBe('detected');
  });

  it('updates screen data on resize', async () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0) as unknown as number);
    const { result } = renderHook(() => useDevice());
    const before = result.current;
    await act(async () => {
      (window as unknown as { happyDOM: { setViewport(size: { width: number; height: number }): void } }).happyDOM.setViewport({ width: 333, height: 777 });
      window.dispatchEvent(new Event('resize'));
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(result.current.screen.viewportWidth).toBe(333);
    expect(result.current).not.toBe(before);
  });

  it('can stop watching', async () => {
    const add = vi.spyOn(window, 'addEventListener');
    renderHook(() => useDevice({ watch: false }));
    expect(add).not.toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('analyses a custom User-Agent', () => {
    const { result } = renderHook(() => useDevice({ userAgent: WINDOWS_CHROME }));
    expect(result.current.isDesktop).toBe(true);
  });
});

describe('useDeviceAsync', () => {
  it('resolves to the enriched result without breaking when hints are unavailable', async () => {
    const { result } = renderHook(() => useDeviceAsync());
    expect(result.current.type).toBe('mobile');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(result.current.browser.name).toBe('Safari');
  });
});

describe('DeviceProvider', () => {
  function Label() {
    const device = useDeviceContext();
    return <span data-testid="type">{device.type}</span>;
  }

  it('shares one detection with descendants', () => {
    render(
      <DeviceProvider>
        <Label />
      </DeviceProvider>,
    );
    expect(screen.getByTestId('type').textContent).toBe('mobile');
  });

  it('throws a helpful error outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Label />)).toThrow(/DeviceProvider/);
  });

  it('renders the server-provided result during SSR', () => {
    const initial = parseUserAgent(WINDOWS_CHROME);
    const html = renderToString(
      <DeviceProvider initial={initial}>
        <Label />
      </DeviceProvider>,
    );
    expect(html).toContain('desktop');
  });
});

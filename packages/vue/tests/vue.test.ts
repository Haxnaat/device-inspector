import { mount } from '@vue/test-utils';
import { clearCache, parseUserAgent } from 'device-inspector';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { DeviceInspectorPlugin, injectDevice, useDevice } from '../src';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

beforeEach(() => {
  Object.defineProperty(window.navigator, 'userAgent', { value: IPHONE, configurable: true });
  clearCache();
});
afterEach(() => clearCache());

const Probe = defineComponent({
  props: { initialUa: { type: String, default: '' } },
  setup(props) {
    const device = useDevice(props.initialUa ? { initial: parseUserAgent(props.initialUa) } : {});
    return () => h('span', `${device.value.type}:${device.value.screen.viewportWidth ?? 'n/a'}`);
  },
});

describe('useDevice', () => {
  it('detects after mount', async () => {
    const wrapper = mount(Probe);
    await nextTick();
    expect(wrapper.text()).toBe(`mobile:${window.innerWidth}`);
  });

  it('reacts to resize and cleans up listeners on unmount', async () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const wrapper = mount(Probe);
    await nextTick();
    (window as unknown as { happyDOM: { setViewport(size: { width: number; height: number }): void } }).happyDOM.setViewport({ width: 321, height: 700 });
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(wrapper.text()).toBe('mobile:321');
    wrapper.unmount();
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('renders the initial result on the server without touching the browser', async () => {
    const app = createSSRApp(Probe, { initialUa: WINDOWS_CHROME });
    const html = await renderToString(app);
    expect(html).toContain('desktop:n/a');
  });

  it('returns a read-only ref', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          const device = useDevice();
          vi.spyOn(console, 'warn').mockImplementation(() => {});
          (device as unknown as { value: unknown }).value = null;
          return () => h('span', device.value?.type ?? 'null');
        },
      }),
    );
    await nextTick();
    expect(wrapper.text()).toBe('mobile');
  });
});

describe('DeviceInspectorPlugin', () => {
  it('provides one shared device to all components', async () => {
    const Child = defineComponent({
      setup() {
        const device = injectDevice();
        return () => h('em', device.value.os.name ?? '');
      },
    });
    const wrapper = mount(Child, { global: { plugins: [[DeviceInspectorPlugin, {}]] } });
    await nextTick();
    expect(wrapper.text()).toBe('iOS');
    expect(wrapper.vm.$device.value.isMobile).toBe(true);
  });

  it('injectDevice falls back to a local useDevice without the plugin', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          const device = injectDevice();
          return () => h('em', device.value.type);
        },
      }),
    );
    await nextTick();
    expect(wrapper.text()).toBe('mobile');
  });
});

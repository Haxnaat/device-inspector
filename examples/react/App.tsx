// React example (Vite or Next.js client component).
import { DeviceProvider, useDevice, useDeviceAsync, useDeviceContext } from '@device-inspector/react';

function Summary() {
  const device = useDeviceContext();
  return (
    <ul>
      <li>
        Type: <strong>{device.type}</strong> ({device.device.status})
      </li>
      <li>
        Browser: {device.browser.name ?? 'unknown'} {device.browser.version}
      </li>
      <li>
        OS: {device.os.name ?? 'unknown'} {device.os.version ?? '(version hidden by the browser)'}
      </li>
      <li>
        Viewport: {device.screen.viewportWidth}×{device.screen.viewportHeight} ({device.screen.orientation})
      </li>
    </ul>
  );
}

function ResponsiveNav() {
  const { isMobile, isTablet } = useDevice();
  return <nav>{isMobile ? 'Hamburger menu' : isTablet ? 'Compact nav' : 'Full nav'}</nav>;
}

function ExactVersion() {
  const { os, detection } = useDeviceAsync();
  return (
    <p>
      {os.name} {os.version ?? '?'} via {detection.clientHints === 'high-entropy' ? 'Client Hints' : 'User-Agent'}
    </p>
  );
}

export default function App() {
  return (
    <DeviceProvider>
      <ResponsiveNav />
      <Summary />
      <ExactVersion />
    </DeviceProvider>
  );
}

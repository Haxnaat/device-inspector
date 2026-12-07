// Angular 17+ standalone component example.
// app.config.ts: providers: [provideDeviceInspector({ clientHints: true })]
import { Component, computed } from '@angular/core';
import { injectDevice } from '@device-inspector/angular';

@Component({
  selector: 'app-device-banner',
  standalone: true,
  template: `
    @if (device().isMobile) {
      <p>You're on a phone.</p>
    } @else if (device().isTablet) {
      <p>You're on a tablet.</p>
    } @else {
      <p>You're on a {{ device().type }}.</p>
    }
    <small>{{ summary() }}</small>
  `,
})
export class DeviceBannerComponent {
  readonly device = injectDevice();
  readonly summary = computed(() => {
    const d = this.device();
    return `${d.browser.name ?? 'Unknown browser'} on ${d.os.name ?? 'unknown OS'} · ${d.screen.viewportWidth}px · ${d.detection.confidence} confidence`;
  });
}

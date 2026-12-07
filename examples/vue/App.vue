<!-- Vue 3 example. Register the plugin once: app.use(DeviceInspectorPlugin, { clientHints: true }) -->
<script setup lang="ts">
import { computed } from 'vue';
import { injectDevice } from '@device-inspector/vue';

const device = injectDevice();
const os = computed(() => `${device.value.os.name ?? 'unknown'} ${device.value.os.version ?? ''}`.trim());
</script>

<template>
  <nav v-if="device.isMobile">Hamburger menu</nav>
  <nav v-else>Full navigation</nav>

  <ul>
    <li>Type: {{ device.type }} ({{ device.device.status }})</li>
    <li>Browser: {{ device.browser.name }} {{ device.browser.version }}</li>
    <li>OS: {{ os }}</li>
    <li>Viewport: {{ device.screen.viewportWidth }}×{{ device.screen.viewportHeight }}</li>
    <li>Confidence: {{ device.detection.confidence }}</li>
  </ul>
</template>

import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  // Angular packages are ESM-only.
  format: ['esm'],
  dts: true,
  clean: true,
  target: 'es2022',
  external: ['@angular/core', 'device-inspector'],
});

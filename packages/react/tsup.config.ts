import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  target: 'es2020',
  external: ['react', 'device-inspector'],
  // Marks the hooks as client code for React Server Components (Next.js App Router).
  banner: { js: "'use client';" },
});

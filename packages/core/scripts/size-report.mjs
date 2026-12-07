// Reports raw, minified, gzip and brotli sizes of the built bundles.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { transformSync } from 'esbuild';

const dist = new URL('../dist/', import.meta.url).pathname;
const files = readdirSync(dist).filter((f) => /\.(c?js)$/.test(f));
const kb = (n) => `${(n / 1024).toFixed(2)} KB`.padStart(10);

console.log(`${'file'.padEnd(14)}${'raw'.padStart(10)}${'minified'.padStart(10)}${'min+gzip'.padStart(10)}${'min+brotli'.padStart(12)}`);
for (const file of files) {
  const source = readFileSync(join(dist, file), 'utf8');
  const { code } = transformSync(source, { minify: true, format: file.endsWith('.cjs') ? 'cjs' : 'esm', loader: 'js' });
  console.log(
    `${file.padEnd(14)}${kb(Buffer.byteLength(source))}${kb(Buffer.byteLength(code))}${kb(gzipSync(code, { level: 9 }).length)}${kb(brotliCompressSync(code).length).padStart(12)}`,
  );
}

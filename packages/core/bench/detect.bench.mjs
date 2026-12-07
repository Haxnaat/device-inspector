// Benchmarks the built package. Run `npm run build` first.
import { performance } from 'node:perf_hooks';
import { clearCache, detectFromRequest, parseUserAgent } from '../dist/index.js';

const UAS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Linux; Android 15; SM-S931B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.81 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146/6.0 TV Safari/537.36',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
];

function bench(name, iterations, fn) {
  for (let i = 0; i < Math.min(iterations, 1000); i++) fn(i); // warm-up
  const start = performance.now();
  for (let i = 0; i < iterations; i++) fn(i);
  const ms = performance.now() - start;
  const perOp = (ms * 1000) / iterations;
  console.log(`${name.padEnd(46)} ${Math.round(iterations / (ms / 1000)).toLocaleString().padStart(12)} ops/s  ${perOp.toFixed(2).padStart(8)} µs/op`);
}

console.log(`Node ${process.version}\n`);

bench('parseUserAgent (cold, unique UAs)', 20_000, (i) => {
  parseUserAgent(`${UAS[i % UAS.length]} r/${i}`);
});

clearCache();
bench('parseUserAgent (cached, 10 common UAs)', 1_000_000, (i) => {
  parseUserAgent(UAS[i % UAS.length]);
});

clearCache();
const requests = UAS.map((ua) => ({ headers: { 'user-agent': ua, accept: 'text/html' } }));
bench('detectFromRequest (UA header, cached)', 500_000, (i) => {
  detectFromRequest(requests[i % requests.length]);
});

const hintRequests = UAS.map((ua) => ({
  headers: {
    'user-agent': ua,
    'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
  },
}));
bench('detectFromRequest (UA + Client Hints headers)', 100_000, (i) => {
  detectFromRequest(hintRequests[i % hintRequests.length]);
});

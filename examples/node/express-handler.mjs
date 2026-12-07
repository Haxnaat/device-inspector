// Express-style middleware. device-inspector has no Express dependency;
// this works the same in Express, Fastify (req.raw) and Koa (ctx.req).
//
//   import express from 'express';
//   const app = express();
//   app.use(deviceMiddleware);
//   app.get('/', (req, res) => res.send(req.device.isMobile ? 'mobile' : 'desktop'));
import { detectFromRequest } from 'device-inspector';

export function deviceMiddleware(req, _res, next) {
  req.device = detectFromRequest(req);
  next();
}

// Self-check without Express: node examples/node/express-handler.mjs
if (import.meta.url === `file://${process.argv[1]}`) {
  const req = {
    headers: {
      'user-agent':
        'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      'sec-ch-ua-mobile': '?1',
      'sec-ch-ua-platform': '"Android"',
      'sec-ch-ua-model': '"SM-S931B"',
      'sec-ch-ua-platform-version': '"15.0.0"',
    },
  };
  deviceMiddleware(req, null, () => {
    const { type, browser, os, device, detection } = req.device;
    console.log({ type, browser: browser.name, os: `${os.name} ${os.version}`, model: device.model, sources: detection.sources });
  });
}

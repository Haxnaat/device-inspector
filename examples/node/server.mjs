// Plain Node.js HTTP server. Run: node examples/node/server.mjs, then open http://localhost:3000
import http from 'node:http';
import { ACCEPT_CH, detectFromRequest } from 'device-inspector';

const server = http.createServer((req, res) => {
  const device = detectFromRequest(req);

  // Ask Chromium browsers for high-entropy hints on subsequent requests,
  // and tell caches that the response depends on them.
  res.setHeader('Accept-CH', ACCEPT_CH);
  res.setHeader('Vary', 'User-Agent, Sec-CH-UA, Sec-CH-UA-Mobile, Sec-CH-UA-Platform');

  if (device.isBot) {
    res.setHeader('Content-Type', 'text/plain');
    res.end(`Hello ${device.bot.name} (${device.bot.category})\n`);
    return;
  }

  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify(
      {
        type: device.type,
        browser: `${device.browser.name ?? 'unknown'} ${device.browser.version ?? ''}`.trim(),
        os: `${device.os.name ?? 'unknown'} ${device.os.version ?? ''}`.trim(),
        device: device.device,
        clientHints: device.detection.clientHints,
        confidence: device.detection.confidence,
      },
      null,
      2,
    ),
  );
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, () => console.log(`Listening on http://localhost:${port}`));

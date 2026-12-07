// Parse any User-Agent from the command line:
//   node examples/node/parse-cli.mjs "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) ..."
import { parseUserAgent } from 'device-inspector';

const ua = process.argv.slice(2).join(' ');
if (!ua) {
  console.error('Usage: node parse-cli.mjs "<user-agent>"');
  process.exit(1);
}

const { type, browser, os, device, bot, cpu, detection } = parseUserAgent(ua);
console.log(JSON.stringify({ type, browser, os, device, cpu, bot, detection }, null, 2));

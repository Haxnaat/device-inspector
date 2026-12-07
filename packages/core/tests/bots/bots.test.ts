import { describe, expect, it } from 'vitest';
import { isBot, parseUserAgent } from '../../src';
import { UA, type FixtureName } from '../fixtures/user-agents';

const cases: [FixtureName, string, string][] = [
  ['googlebot', 'Googlebot', 'search-engine'],
  ['googlebotSmartphone', 'Googlebot', 'search-engine'],
  ['bingbot', 'Bingbot', 'search-engine'],
  ['gptBot', 'GPTBot', 'ai'],
  ['facebookExternalHit', 'Facebook External Hit', 'social'],
  ['curl', 'curl', 'library'],
  ['pythonRequests', 'python-requests', 'library'],
  ['headlessChrome', 'HeadlessChrome', 'automation'],
  ['genericCrawler', 'ExampleCrawler', 'crawler'],
  ['selfIdentifiedAgent', 'Unknown crawler', 'crawler'],
];

describe('bot detection', () => {
  it.each(cases)('%s -> %s (%s)', (fixture, name, category) => {
    const info = parseUserAgent(UA[fixture]);
    expect(info.isBot).toBe(true);
    expect(info.type).toBe('bot');
    expect(info.bot).toEqual({ isBot: true, name, category });
    expect(isBot(info)).toBe(true);
  });

  it('does not report the device a crawler impersonates', () => {
    const info = parseUserAgent(UA.googlebotSmartphone);
    expect(info.isMobile).toBe(false);
    expect(info.device).toMatchObject({ type: 'bot', vendor: null, model: null });
  });

  it('gives generic crawler matches lower confidence than named bots', () => {
    expect(parseUserAgent(UA.googlebot).detection.confidence).toBe('high');
    expect(parseUserAgent(UA.genericCrawler).detection.confidence).toBe('medium');
  });

  it.each([
    ['windowsChrome'],
    ['iphoneSafari'],
    ['androidChromeGalaxyS25'],
    ['cubot'],
    ['samsungTizenTV'],
  ] as [FixtureName][])('%s is not a bot', (fixture) => {
    const info = parseUserAgent(UA[fixture]);
    expect(info.isBot).toBe(false);
    expect(info.bot).toEqual({ isBot: false, name: null, category: null });
  });

  it('detects common AI and SEO crawlers', () => {
    expect(parseUserAgent('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)').bot.name).toBe('ClaudeBot');
    expect(parseUserAgent('Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)').bot.category).toBe('seo');
    expect(parseUserAgent('Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)').bot.name).toBe('YandexBot');
    expect(parseUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)').bot.name).toBe('Applebot');
  });
});

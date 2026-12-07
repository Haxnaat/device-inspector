import type { BotCategory } from '../types';

export interface ParsedBot {
  readonly name: string;
  readonly category: BotCategory;
}

type BotRule = readonly [pattern: RegExp, name: string, category: BotCategory];

/** Ordered from most to least specific. */
const BOT_RULES: readonly BotRule[] = [
  // AI crawlers and agents
  [/\bGPTBot\b/i, 'GPTBot', 'ai'],
  [/\bChatGPT-User\b/i, 'ChatGPT-User', 'ai'],
  [/\bOAI-SearchBot\b/i, 'OAI-SearchBot', 'ai'],
  [/\bClaudeBot\b/i, 'ClaudeBot', 'ai'],
  [/\bClaude-(?:Web|User|SearchBot)\b/i, 'Claude', 'ai'],
  [/\banthropic-ai\b/i, 'Anthropic', 'ai'],
  [/\bPerplexity(?:Bot|-User)\b/i, 'PerplexityBot', 'ai'],
  [/\bCCBot\b/, 'CCBot', 'ai'],
  [/\bBytespider\b/i, 'Bytespider', 'ai'],
  [/\bAmazonbot\b/i, 'Amazonbot', 'ai'],
  [/\bMeta-External(?:Agent|Fetcher)\b/i, 'Meta External Agent', 'ai'],
  [/\bcohere-ai\b/i, 'Cohere', 'ai'],

  // Search engines
  [/\bGoogle-InspectionTool\b/i, 'Google-InspectionTool', 'search-engine'],
  [/\bAdsBot-Google(?:-Mobile)?\b/i, 'AdsBot-Google', 'search-engine'],
  [/\bMediapartners-Google\b/i, 'Mediapartners-Google', 'search-engine'],
  [/\bStorebot-Google\b/i, 'Storebot-Google', 'search-engine'],
  [/\bGoogleOther\b/i, 'GoogleOther', 'search-engine'],
  [/\bAPIs-Google\b/i, 'APIs-Google', 'search-engine'],
  [/\bGooglebot(?:-(?:Image|News|Video))?\b/i, 'Googlebot', 'search-engine'],
  [/\bbingbot\b/i, 'Bingbot', 'search-engine'],
  [/\bBingPreview\b/i, 'BingPreview', 'search-engine'],
  [/\bmsnbot\b/i, 'MSNBot', 'search-engine'],
  [/\bYahoo! Slurp\b|\bSlurp\b/i, 'Yahoo! Slurp', 'search-engine'],
  [/\bDuckDuck(?:Go-Favicons-)?Bot\b/i, 'DuckDuckBot', 'search-engine'],
  [/\bBaiduspider\b/i, 'Baiduspider', 'search-engine'],
  [/\bYandex(?:Bot|Images|Mobile(?:Bot)?|Metrika|Direct)\b/i, 'YandexBot', 'search-engine'],
  [/\bSogou\b.*\bspider\b/i, 'Sogou Spider', 'search-engine'],
  [/\bApplebot\b/i, 'Applebot', 'search-engine'],
  [/\bPetalBot\b/i, 'PetalBot', 'search-engine'],
  [/\bSeznamBot\b/i, 'SeznamBot', 'search-engine'],
  [/\bNaverbot|\bYeti\//i, 'Naver Yeti', 'search-engine'],
  [/\bExabot\b/i, 'Exabot', 'search-engine'],
  [/\bqwantbot\b|\bQwantify\b/i, 'Qwantbot', 'search-engine'],

  // Social / link previews
  [/\bfacebookexternalhit\b|\bfacebookcatalog\b/i, 'Facebook External Hit', 'social'],
  [/\bTwitterbot\b/i, 'Twitterbot', 'social'],
  [/\bLinkedInBot\b/i, 'LinkedInBot', 'social'],
  [/\bPinterest(?:bot)?\/[\d.]+.*\+http/i, 'Pinterestbot', 'social'],
  [/\bSlack(?:bot|-ImgProxy)\b/i, 'Slackbot', 'social'],
  [/\bDiscordbot\b/i, 'Discordbot', 'social'],
  [/\bTelegramBot\b/i, 'TelegramBot', 'social'],
  [/\bWhatsApp\/[\d.]+\s/i, 'WhatsApp', 'social'],
  [/\bSkypeUriPreview\b/i, 'Skype URI Preview', 'social'],
  [/\bredditbot\b/i, 'Redditbot', 'social'],
  [/\bEmbedly\b/i, 'Embedly', 'social'],

  // SEO tools
  [/\bAhrefs(?:Bot|SiteAudit)\b/i, 'AhrefsBot', 'seo'],
  [/\bSemrushBot\b/i, 'SemrushBot', 'seo'],
  [/\bMJ12bot\b/i, 'MJ12bot', 'seo'],
  [/\bDotBot\b/i, 'DotBot', 'seo'],
  [/\brogerbot\b/i, 'Rogerbot', 'seo'],
  [/\bScreaming Frog\b/i, 'Screaming Frog', 'seo'],
  [/\bDataForSeoBot\b/i, 'DataForSeoBot', 'seo'],

  // Monitoring / performance
  [/\bChrome-Lighthouse\b|\bLighthouse\b/, 'Lighthouse', 'monitoring'],
  [/\bUptimeRobot\b/i, 'UptimeRobot', 'monitoring'],
  [/\bPingdom/i, 'Pingdom', 'monitoring'],
  [/\bStatusCake\b/i, 'StatusCake', 'monitoring'],
  [/\bGTmetrix\b/i, 'GTmetrix', 'monitoring'],
  [/\bPTST\//, 'WebPageTest', 'monitoring'],
  [/\bDatadog(?:Synthetics)?\b/i, 'Datadog', 'monitoring'],
  [/\bNewRelicPinger\b/i, 'New Relic', 'monitoring'],

  // Automation / headless browsers
  [/\bHeadlessChrome\//, 'HeadlessChrome', 'automation'],
  [/\bPhantomJS\b/i, 'PhantomJS', 'automation'],
  [/\bSelenium\b/i, 'Selenium', 'automation'],
  [/\bPuppeteer\b/i, 'Puppeteer', 'automation'],
  [/\bPlaywright\b/i, 'Playwright', 'automation'],

  // HTTP libraries and command line tools
  [/^curl\//i, 'curl', 'library'],
  [/^Wget\//i, 'Wget', 'library'],
  [/^python-requests\//i, 'python-requests', 'library'],
  [/^python-urllib|^Python-urllib/i, 'Python urllib', 'library'],
  [/^aiohttp\//i, 'aiohttp', 'library'],
  [/^httpx\//i, 'httpx', 'library'],
  [/^Go-http-client\//i, 'Go-http-client', 'library'],
  [/^node-fetch\b/i, 'node-fetch', 'library'],
  [/^axios\//i, 'axios', 'library'],
  [/^undici\b/i, 'undici', 'library'],
  [/^okhttp\//i, 'OkHttp', 'library'],
  [/^Apache-HttpClient\//i, 'Apache HttpClient', 'library'],
  [/^Java\/[\d.]/i, 'Java', 'library'],
  [/^libwww-perl\//i, 'libwww-perl', 'library'],
  [/^PostmanRuntime\//i, 'PostmanRuntime', 'library'],
  [/^insomnia\//i, 'Insomnia', 'library'],
  [/\bScrapy\//i, 'Scrapy', 'library'],
];

/** Generic crawler token, e.g. `ExampleBot/1.0`, `foo-crawler`, `bar_spider`. */
const GENERIC_BOT = /(?:^|[\s(;,])([\w.-]{0,60}?(?:bot|crawler|spider|scraper))(?=[\s/;),+]|$)/i;
const GENERIC_URL = /\+https?:\/\//i;
/** Real devices or browsers whose names end in "bot". */
const NOT_A_BOT = /\bCUBOT\b|\bTalkBot\b/i;

export function parseBot(ua: string): ParsedBot | null {
  for (const [pattern, name, category] of BOT_RULES) {
    if (pattern.test(ua)) return { name, category };
  }

  if (NOT_A_BOT.test(ua)) return null;

  const generic = GENERIC_BOT.exec(ua);
  if (generic?.[1]) return { name: generic[1], category: 'crawler' };

  // Self-identifying crawlers usually advertise an info URL: "(compatible; Foo/1.0; +https://foo.example)".
  if (GENERIC_URL.test(ua)) {
    const token = /compatible;\s*([^;/)]+)/i.exec(ua)?.[1]?.trim();
    return { name: token || 'Unknown crawler', category: 'crawler' };
  }

  return null;
}

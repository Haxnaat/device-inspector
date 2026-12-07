import type { HeaderRecord, HeadersGetter, RequestLike } from '../types';
import { safe } from './browser';

function isHeadersGetter(headers: unknown): headers is HeadersGetter {
  return !!headers && typeof (headers as HeadersGetter).get === 'function';
}

/**
 * Returns a case-insensitive header reader for Node `IncomingMessage`,
 * Express, Fetch `Request`/`Headers`, or a plain header object.
 * Repeated headers are joined with `", "` as in RFC 9110.
 */
export function createHeaderReader(input: RequestLike | HeaderRecord | HeadersGetter | null | undefined): (name: string) => string | null {
  const headers: unknown = safe(() => {
    if (!input || typeof input !== 'object') return null;
    if (isHeadersGetter(input)) return input;
    if ('headers' in input && (input as RequestLike).headers !== undefined) return (input as RequestLike).headers ?? null;
    return input;
  }, null);

  if (!headers || typeof headers !== 'object') return () => null;

  if (isHeadersGetter(headers)) {
    return (name) => safe(() => headers.get(name), null);
  }

  const record = headers as HeaderRecord;
  const lowerKeys = new Map<string, string>();
  for (const key of Object.keys(record)) lowerKeys.set(key.toLowerCase(), key);

  return (name) => {
    const key = lowerKeys.get(name.toLowerCase());
    if (key === undefined) return null;
    const value = record[key];
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.filter((v) => typeof v === 'string').join(', ') || null;
    return null;
  };
}

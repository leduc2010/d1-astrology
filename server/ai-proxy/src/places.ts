/**
 * City search for the birth place picker: the app sends only the text the owner typed, the Worker
 * asks the Open-Meteo geocoder (GeoNames data, CC BY 4.0) and returns name, region, coordinates
 * and IANA time zone. Nothing is stored or logged.
 *
 * POST /v1/places { query, language } -> 200 application/json { places: Place[] }
 * Errors: 400 bad request, 401 wrong app key, 405 method, 413 too large, 429 rate limited, 502 geocoder failed.
 */

/** Cloudflare's rate limiting binding (wrangler.toml `[[ratelimits]]`). */
type RateLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

export type PlacesEnv = {
  /** Optional secret the app sends as X-App-Key. */
  APP_KEY?: string;
  /** Optional secret for Open-Meteo's commercial geocoder; without it the free endpoint is used. */
  GEOCODER_API_KEY?: string;
  PLACES_LIMITER?: RateLimiter;
};

export type Place = {
  readonly name: string;
  /** "Region, Country", or whichever of the two is known. */
  readonly region: string;
  readonly lat: number;
  readonly lon: number;
  /** IANA zone, e.g. "Asia/Ho_Chi_Minh". */
  readonly tz: string;
};

export type PlacesRequest = { readonly query: string; readonly language: string };

export const PLACES_PATH = '/v1/places';
export const PLACES_LIMITS = Object.freeze({ minQuery: 2, maxQuery: 80, maxResults: 10, maxBodyBytes: 1_000 });

const FREE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const CUSTOMER_URL = 'https://customer-geocoding-api.open-meteo.com/v1/search';
const GEOCODER_TIMEOUT_MS = 8_000;
const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;

export class PlacesBadRequest extends Error {}

/** Checks the body the app sent; throws [PlacesBadRequest] with a short reason. */
export function parsePlacesRequest(body: unknown): PlacesRequest {
  const { query, language } = (body ?? {}) as { query?: unknown; language?: unknown };
  if (typeof query !== 'string') throw new PlacesBadRequest('query');
  const trimmed = query.trim().replace(/\s+/g, ' ');
  if (trimmed.length < PLACES_LIMITS.minQuery || trimmed.length > PLACES_LIMITS.maxQuery) {
    throw new PlacesBadRequest('query');
  }
  if (typeof language !== 'string' || !LANGUAGE.test(language)) throw new PlacesBadRequest('language');
  return { query: trimmed, language };
}

/** The geocoder URL for [request]; the key, when set, goes to the commercial endpoint. */
export function geocoderUrl(request: PlacesRequest, apiKey?: string): string {
  const url = new URL(apiKey ? CUSTOMER_URL : FREE_URL);
  url.searchParams.set('name', request.query);
  url.searchParams.set('count', String(PLACES_LIMITS.maxResults));
  // Open-Meteo takes the bare language ("pt", "zh"); it falls back to English for unknown ones.
  url.searchParams.set('language', request.language.split('-')[0]);
  url.searchParams.set('format', 'json');
  if (apiKey) url.searchParams.set('apikey', apiKey);
  return url.toString();
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const inRange = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;

/**
 * GeoNames files some northern Vietnamese towns under Asia/Bangkok; the app keeps Vietnam's own
 * North/South offset history under Asia/Ho_Chi_Minh, so every place in VN gets that zone.
 */
const VIETNAM_ZONE = 'Asia/Ho_Chi_Minh';

/** Maps the geocoder's answer to [Place]s; drops entries without coordinates or a time zone. */
export function toPlaces(body: unknown): Place[] {
  const results = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  const places: Place[] = [];
  for (const raw of results.slice(0, PLACES_LIMITS.maxResults)) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const name = text(item.name);
    const tz = text(item.country_code) === 'VN' ? VIETNAM_ZONE : text(item.timezone);
    if (!name || !tz || !inRange(item.latitude, 90) || !inRange(item.longitude, 180)) continue;
    const admin = text(item.admin1);
    const country = text(item.country);
    const region = [admin === name ? '' : admin, country].filter(Boolean).join(', ');
    places.push({ name, region, lat: item.latitude, lon: item.longitude, tz });
  }
  return places;
}

const respond = (status: number, body: string, type = 'text/plain; charset=utf-8'): Response =>
  new Response(body, { status, headers: { 'content-type': type, 'cache-control': 'no-store' } });

export async function handlePlaces(request: Request, env: PlacesEnv, fetcher: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'POST') return respond(405, 'method');
  if (env.APP_KEY && request.headers.get('x-app-key') !== env.APP_KEY) return respond(401, 'key');

  const client = request.headers.get('cf-connecting-ip') ?? 'unknown';
  if (env.PLACES_LIMITER && !(await env.PLACES_LIMITER.limit({ key: client })).success) {
    return respond(429, 'slow down');
  }

  if (Number(request.headers.get('content-length') ?? 0) > PLACES_LIMITS.maxBodyBytes) return respond(413, 'too large');
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > PLACES_LIMITS.maxBodyBytes) return respond(413, 'too large');
  let parsed: PlacesRequest;
  try {
    parsed = parsePlacesRequest(JSON.parse(raw));
  } catch (e) {
    return respond(400, e instanceof PlacesBadRequest ? e.message : 'json');
  }

  let upstream: Response;
  try {
    upstream = await fetcher(geocoderUrl(parsed, env.GEOCODER_API_KEY), {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(GEOCODER_TIMEOUT_MS),
    });
  } catch {
    return respond(502, 'geocoder');
  }
  if (upstream.status === 429) return respond(429, 'geocoder busy');
  if (!upstream.ok) {
    // Status only: the URL and body carry what the owner typed.
    console.warn(`geocoder status ${upstream.status}`);
    return respond(502, 'geocoder');
  }
  let body: unknown;
  try {
    body = await upstream.json();
  } catch {
    return respond(502, 'geocoder');
  }
  return respond(200, JSON.stringify({ places: toPlaces(body) }), 'application/json; charset=utf-8');
}

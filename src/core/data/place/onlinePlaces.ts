import { birthPlace, type BirthPlace } from '@/core/model';

import { foldPlaceText } from './placeCatalog';

/**
 * Online city search (RN-only) through our own proxy, POST /v1/places (server/ai-proxy/src/places.ts).
 * Only the text typed in the search box and the app language go out: never a name, date or time.
 * The bundled catalog stays the offline answer; online results are added to it.
 */
export interface OnlinePlaceSearch {
  /** Places for [query]; rejects when offline, rate limited or the proxy fails. */
  search(query: string, language: string, signal: AbortSignal): Promise<readonly BirthPlace[]>;
}

/** Shortest query worth asking for (the proxy refuses fewer characters). */
export const MIN_ONLINE_QUERY = 2;
/** The proxy refuses longer queries. */
const MAX_ONLINE_QUERY = 80;
/** Wait for a pause in typing before asking. */
export const PLACE_LOOKUP_DELAY_MS = 350;
const PLACE_SEARCH_TIMEOUT_MS = 8_000;
/** Most places the picker lists after a merge. */
export const MAX_MERGED_PLACES = 10;
/** Two results this close (degrees) with the same name are the same town. */
const SAME_PLACE_DEGREES = 0.25;

type JsonFetch = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export class PlaceSearchError extends Error {
  constructor(readonly status: number) {
    super(`place search failed (${status})`);
    this.name = 'PlaceSearchError';
  }
}

/** One proxy result as BirthPlace, or null when a field is missing or out of range. */
function toBirthPlace(raw: unknown): BirthPlace | null {
  const item = (raw ?? {}) as Record<string, unknown>;
  const { name, region, lat, lon, tz } = item;
  if (typeof name !== 'string' || name.trim() === '' || typeof tz !== 'string' || tz.trim() === '') return null;
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;
  try {
    return birthPlace(name.trim(), typeof region === 'string' ? region.trim() : '', lat, lon, tz.trim());
  } catch {
    return null;
  }
}

/** Reads the proxy's `{ places }` answer; anything malformed is dropped. */
export function parsePlaces(body: unknown): readonly BirthPlace[] {
  const places = (body as { places?: unknown } | null)?.places;
  if (!Array.isArray(places)) return [];
  return places.flatMap((raw) => {
    const place = toBirthPlace(raw);
    return place === null ? [] : [place];
  });
}

export class HttpPlaceSearch implements OnlinePlaceSearch {
  constructor(
    private readonly baseUrl: string,
    private readonly appKey: string,
    private readonly fetcher: JsonFetch = fetch as unknown as JsonFetch,
    private readonly timeoutMs: number = PLACE_SEARCH_TIMEOUT_MS,
  ) {}

  async search(query: string, language: string, signal: AbortSignal): Promise<readonly BirthPlace[]> {
    const inner = new AbortController();
    const onAbort = () => inner.abort();
    signal.addEventListener('abort', onAbort);
    const timer = setTimeout(() => inner.abort(), this.timeoutMs);
    try {
      const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/v1/places`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-app-key': this.appKey },
        body: JSON.stringify({ query: query.trim().slice(0, MAX_ONLINE_QUERY), language }),
        signal: inner.signal,
      });
      if (!response.ok) throw new PlaceSearchError(response.status);
      return parsePlaces(await response.json());
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    }
  }
}

/** True when this build has the proxy, so the picker searches online and credits the data source. */
export function hasOnlinePlaceSearch(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_AI_PROXY_URL);
}

/** The proxy from EXPO_PUBLIC_AI_PROXY_URL, or null: the picker then searches the built-in list only. */
export function placeSearchFromEnv(): OnlinePlaceSearch | null {
  const url = process.env.EXPO_PUBLIC_AI_PROXY_URL;
  if (!url) return null;
  return new HttpPlaceSearch(url, process.env.EXPO_PUBLIC_AI_APP_KEY ?? '');
}

const samePlace = (a: BirthPlace, b: BirthPlace): boolean =>
  foldPlaceText(a.name) === foldPlaceText(b.name) &&
  Math.abs(a.latitude - b.latitude) < SAME_PLACE_DEGREES &&
  Math.abs(a.longitude - b.longitude) < SAME_PLACE_DEGREES;

/** The built-in matches first, then online ones that are not the same town, up to [limit]. */
export function mergePlaces(
  offline: readonly BirthPlace[],
  online: readonly BirthPlace[],
  limit: number = MAX_MERGED_PLACES,
): readonly BirthPlace[] {
  const merged = [...offline];
  for (const place of online) {
    if (!merged.some((known) => samePlace(known, place))) merged.push(place);
  }
  return merged.slice(0, Math.max(limit, 0));
}

/**
 * Debounced online lookups for one picker: each call replaces the one before, a pending request is
 * aborted, and [onPlaces] only hears the answer for the latest query. A failure answers an empty
 * list: the built-in results on screen are the offline answer, and the picker stops showing that
 * it is searching.
 */
export class PlaceLookup {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: AbortController | null = null;

  constructor(
    private readonly search: OnlinePlaceSearch | null,
    private readonly delayMs: number = PLACE_LOOKUP_DELAY_MS,
  ) {}

  /** Starts a lookup for [query]; true when one is on its way, so the picker can show it is searching. */
  lookup(query: string, language: string, onPlaces: (places: readonly BirthPlace[]) => void): boolean {
    this.cancel();
    if (this.search === null || foldPlaceText(query).length < MIN_ONLINE_QUERY) return false;
    const search = this.search;
    const controller = new AbortController();
    this.pending = controller;
    this.timer = setTimeout(() => {
      this.timer = null;
      search.search(query, language, controller.signal).then(
        (places) => {
          if (!controller.signal.aborted) onPlaces(places);
        },
        () => {
          if (!controller.signal.aborted) onPlaces([]);
        },
      );
    }, this.delayMs);
    return true;
  }

  /** Drops the waiting or running lookup (a new query, or the screen closing). */
  cancel(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.pending?.abort();
    this.pending = null;
  }
}

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { handle, type Env } from '../src/index.ts';
import { geocoderUrl, parsePlacesRequest, PlacesBadRequest, toPlaces } from '../src/places.ts';

const env: Env = { AI_BASE_URL: 'https://llm.example/', AI_MODEL: 'test-model', AI_API_KEY: 'secret', APP_KEY: 'app' };

const search = { query: 'Da Lat', language: 'vi' };

const post = (body: unknown, headers: Record<string, string> = { 'x-app-key': 'app' }) =>
  new Request('https://proxy.example/v1/places', { method: 'POST', headers, body: JSON.stringify(body) });

const daLat = {
  name: 'Đà Lạt',
  latitude: 11.94646,
  longitude: 108.44193,
  timezone: 'Asia/Ho_Chi_Minh',
  country: 'Việt Nam',
  admin1: 'Lâm Đồng',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('parsePlacesRequest trims the query and checks its fields', () => {
  assert.deepEqual(parsePlacesRequest({ query: '  Da   Lat ', language: 'pt-BR' }), { query: 'Da Lat', language: 'pt-BR' });
  for (const bad of [
    null,
    { language: 'vi' },
    { query: 'x', language: 'vi' },
    { query: 'x'.repeat(81), language: 'vi' },
    { query: 'Hue', language: 'vietnamese' },
    { query: 'Hue' },
  ]) {
    assert.throws(() => parsePlacesRequest(bad), PlacesBadRequest);
  }
});

test('geocoderUrl uses the free endpoint unless a key is set', () => {
  const free = new URL(geocoderUrl({ query: 'São Paulo', language: 'pt-BR' }));
  assert.equal(free.host, 'geocoding-api.open-meteo.com');
  assert.equal(free.searchParams.get('name'), 'São Paulo');
  assert.equal(free.searchParams.get('language'), 'pt');
  assert.equal(free.searchParams.get('count'), '10');
  assert.equal(free.searchParams.get('apikey'), null);

  const paid = new URL(geocoderUrl(search, 'k1'));
  assert.equal(paid.host, 'customer-geocoding-api.open-meteo.com');
  assert.equal(paid.searchParams.get('apikey'), 'k1');
});

test('toPlaces keeps usable results and builds the region', () => {
  assert.deepEqual(
    toPlaces({
      results: [
        daLat,
        { ...daLat, name: 'Singapore', admin1: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore' },
        { ...daLat, admin1: undefined, country: undefined },
        { ...daLat, name: 'Sơn La', country_code: 'VN', timezone: 'Asia/Bangkok' },
        { ...daLat, timezone: undefined },
        { ...daLat, latitude: 91 },
        { ...daLat, longitude: 'east' },
        null,
      ],
    }),
    [
      { name: 'Đà Lạt', region: 'Lâm Đồng, Việt Nam', lat: 11.94646, lon: 108.44193, tz: 'Asia/Ho_Chi_Minh' },
      { name: 'Singapore', region: 'Singapore', lat: 11.94646, lon: 108.44193, tz: 'Asia/Singapore' },
      { name: 'Đà Lạt', region: '', lat: 11.94646, lon: 108.44193, tz: 'Asia/Ho_Chi_Minh' },
      { name: 'Sơn La', region: 'Lâm Đồng, Việt Nam', lat: 11.94646, lon: 108.44193, tz: 'Asia/Ho_Chi_Minh' },
    ],
  );
  assert.deepEqual(toPlaces({}), []);
  assert.deepEqual(toPlaces(null), []);
});

test('handle answers /v1/places with places from the geocoder', async () => {
  let called = '';
  const fetcher = (async (input: string | URL | Request) => {
    called = String(input);
    return json({ results: [daLat] });
  }) as typeof fetch;
  const response = await handle(post(search), { ...env, GEOCODER_API_KEY: 'k1' }, fetcher);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  assert.deepEqual(await response.json(), {
    places: [{ name: 'Đà Lạt', region: 'Lâm Đồng, Việt Nam', lat: 11.94646, lon: 108.44193, tz: 'Asia/Ho_Chi_Minh' }],
  });
  assert.match(called, /^https:\/\/customer-geocoding-api\.open-meteo\.com\/v1\/search\?/);
  assert.match(called, /name=Da\+Lat/);
});

test('handle maps /v1/places errors to statuses', async () => {
  const ok = (async () => json({ results: [] })) as unknown as typeof fetch;
  assert.equal((await handle(post(search, {}), env, ok)).status, 401);
  assert.equal((await handle(new Request('https://proxy.example/v1/places'), env, ok)).status, 405);
  assert.equal((await handle(post({ query: 'x', language: 'vi' }), env, ok)).status, 400);
  assert.equal((await handle(post({ ...search, query: 'x'.repeat(2_000) }), env, ok)).status, 413);

  const limited = { ...env, PLACES_LIMITER: { limit: async () => ({ success: false }) } };
  assert.equal((await handle(post(search), limited, ok)).status, 429);

  const busy = (async () => json({}, 429)) as unknown as typeof fetch;
  assert.equal((await handle(post(search), env, busy)).status, 429);
  const broken = (async () => json({}, 500)) as unknown as typeof fetch;
  assert.equal((await handle(post(search), env, broken)).status, 502);
  const garbled = (async () => new Response('<html>', { status: 200 })) as unknown as typeof fetch;
  assert.equal((await handle(post(search), env, garbled)).status, 502);
  const offline = (async () => {
    throw new Error('down');
  }) as unknown as typeof fetch;
  assert.equal((await handle(post(search), env, offline)).status, 502);
});

test('the places route does not use the Ask AI limiter', async () => {
  const ok = (async () => json({ results: [] })) as unknown as typeof fetch;
  const askOnly = { ...env, ASK_LIMITER: { limit: async () => ({ success: false }) } };
  assert.equal((await handle(post(search), askOnly, ok)).status, 200);
});

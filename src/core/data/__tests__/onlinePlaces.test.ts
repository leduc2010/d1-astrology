import { birthPlace, type BirthPlace } from '../../model';
import {
  HttpPlaceSearch,
  MAX_MERGED_PLACES,
  mergePlaces,
  type OnlinePlaceSearch,
  parsePlaces,
  PlaceLookup,
  PlaceSearchError,
} from '../place/onlinePlaces';
import { PlaceCatalog } from '../place/placeCatalog';

// Made-up searches; the places are real towns, nobody's birth data.
const daLat = { name: 'Đà Lạt', region: 'Lâm Đồng, Việt Nam', lat: 11.94646, lon: 108.44193, tz: 'Asia/Ho_Chi_Minh' };
const lisbon = birthPlace('Lisboa', 'Portugal', 38.71667, -9.13333, 'Europe/Lisbon');
const porto = birthPlace('Porto', 'Portugal', 41.14961, -8.61099, 'Europe/Lisbon');

describe('parsePlaces', () => {
  test('reads the proxy answer and drops broken entries', () => {
    const places = parsePlaces({
      places: [
        daLat,
        { ...daLat, region: undefined },
        { ...daLat, name: '  ' },
        { ...daLat, tz: '' },
        { ...daLat, lat: '11' },
        { ...daLat, lat: 95 },
        null,
      ],
    });
    expect(places.map((it) => [it.name, it.region, it.zoneId])).toEqual([
      ['Đà Lạt', 'Lâm Đồng, Việt Nam', 'Asia/Ho_Chi_Minh'],
      ['Đà Lạt', '', 'Asia/Ho_Chi_Minh'],
    ]);
    expect(places[0]!.latitude).toBeCloseTo(11.94646);
  });

  test('anything that is not a list gives nothing', () => {
    expect(parsePlaces(null)).toEqual([]);
    expect(parsePlaces({})).toEqual([]);
    expect(parsePlaces({ places: 'Hue' })).toEqual([]);
  });
});

describe('HttpPlaceSearch', () => {
  const answer = (status: number, body: unknown) =>
    jest.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body });

  test('posts only the trimmed query and language with the app key', async () => {
    const fetcher = answer(200, { places: [daLat] });
    const search = new HttpPlaceSearch('https://proxy.example/', 'app', fetcher);
    const places = await search.search(`  ${'Đà Lạt'.padEnd(100, 'x')} `, 'vi', new AbortController().signal);
    expect(places.map((it) => it.name)).toEqual(['Đà Lạt']);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://proxy.example/v1/places');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-app-key': 'app' });
    const body = JSON.parse(init.body);
    expect(Object.keys(body).sort()).toEqual(['language', 'query']);
    expect(body.language).toBe('vi');
    expect(body.query).toHaveLength(80);
    expect(body.query.startsWith('Đà Lạt')).toBe(true);
  });

  test('a failed answer rejects with its status', async () => {
    const search = new HttpPlaceSearch('https://proxy.example', 'app', answer(429, {}));
    await expect(search.search('Hue', 'en', new AbortController().signal)).rejects.toEqual(new PlaceSearchError(429));
  });

  test('the caller can abort a running request', async () => {
    let seen: AbortSignal | null = null;
    const fetcher = jest.fn((_url: string, init: { signal: AbortSignal }) => {
      seen = init.signal;
      return new Promise<never>(() => undefined);
    });
    const caller = new AbortController();
    void new HttpPlaceSearch('https://proxy.example', 'app', fetcher).search('Hue', 'en', caller.signal);
    caller.abort();
    expect(seen!.aborted).toBe(true);
  });
});

describe('mergePlaces', () => {
  test('keeps built-in results first and skips the same town online', () => {
    const builtIn = PlaceCatalog.search('Đà Lạt');
    const online = parsePlaces({ places: [{ ...daLat, lat: daLat.lat + 0.01 }] });
    const merged = mergePlaces([...builtIn, lisbon], [...online, porto]);
    expect(merged.slice(0, builtIn.length + 1)).toEqual([...builtIn, lisbon]);
    expect(merged.filter((it) => it.name === 'Đà Lạt')).toHaveLength(builtIn.length);
    expect(merged[merged.length - 1]).toBe(porto);
  });

  test('a same-name town far away is a different place', () => {
    const otherPorto = birthPlace('Porto', 'Brasil', -30.03, -51.23, 'America/Sao_Paulo');
    expect(mergePlaces([porto], [otherPorto])).toEqual([porto, otherPorto]);
  });

  test('stops at the limit', () => {
    const many = Array.from({ length: 15 }, (_, i) => birthPlace(`Town ${i}`, '', i, i, 'UTC'));
    expect(mergePlaces([], many)).toHaveLength(MAX_MERGED_PLACES);
    expect(mergePlaces([lisbon], many, 3)).toEqual([lisbon, many[0], many[1]]);
  });
});

describe('PlaceLookup', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  class FakeSearch implements OnlinePlaceSearch {
    readonly calls: { query: string; language: string; signal: AbortSignal }[] = [];
    result: Promise<readonly BirthPlace[]> = Promise.resolve([porto]);

    search(query: string, language: string, signal: AbortSignal): Promise<readonly BirthPlace[]> {
      this.calls.push({ query, language, signal });
      return this.result;
    }
  }

  const flush = async () => {
    await Promise.resolve();
    await Promise.resolve();
  };

  test('waits for a pause in typing and asks only for the last query', async () => {
    const search = new FakeSearch();
    const lookup = new PlaceLookup(search, 300);
    const heard = jest.fn();
    lookup.lookup('Po', 'pt-BR', heard);
    jest.advanceTimersByTime(200);
    lookup.lookup('Port', 'pt-BR', heard);
    jest.advanceTimersByTime(299);
    expect(search.calls).toHaveLength(0);
    jest.advanceTimersByTime(1);
    await flush();
    expect(search.calls.map((it) => it.query)).toEqual(['Port']);
    expect(search.calls[0]!.language).toBe('pt-BR');
    expect(heard).toHaveBeenCalledWith([porto]);
  });

  test('skips short queries and builds without the proxy', () => {
    const search = new FakeSearch();
    expect(new PlaceLookup(search, 0).lookup(' a ', 'en', jest.fn())).toBe(false);
    jest.runAllTimers();
    expect(search.calls).toHaveLength(0);
    expect(new PlaceLookup(null, 0).lookup('Porto', 'en', jest.fn())).toBe(false);
    expect(new PlaceLookup(search, 0).lookup('Porto', 'en', jest.fn())).toBe(true);
  });

  test('an answer that arrives after a newer query is dropped', async () => {
    let settle: (places: readonly BirthPlace[]) => void = () => undefined;
    const search = new FakeSearch();
    search.result = new Promise((resolve) => {
      settle = resolve;
    });
    const lookup = new PlaceLookup(search, 0);
    const heard = jest.fn();
    lookup.lookup('Porto', 'en', heard);
    jest.runAllTimers();
    lookup.lookup('Por', 'en', jest.fn());
    expect(search.calls[0]!.signal.aborted).toBe(true);
    settle([porto]);
    await flush();
    expect(heard).not.toHaveBeenCalled();
  });

  test('a failure answers an empty list and cancel drops a waiting lookup', async () => {
    const search = new FakeSearch();
    search.result = Promise.reject(new PlaceSearchError(502));
    const lookup = new PlaceLookup(search, 0);
    const heard = jest.fn();
    lookup.lookup('Porto', 'en', heard);
    jest.runAllTimers();
    await flush();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith([]);
    heard.mockClear();

    lookup.lookup('Lisboa', 'en', heard);
    lookup.cancel();
    jest.runAllTimers();
    await flush();
    expect(search.calls).toHaveLength(1);
    expect(heard).not.toHaveBeenCalled();
  });
});

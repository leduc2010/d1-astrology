import { createVedicReadingRepository, MAX_VEDIC_READINGS } from '../vedicReadingRepository';
import { MemoryKeyValueStore } from '../storage/keyValueStore';
import { HttpAskAi } from '../ai/askAi';

describe('VedicReadingRepository', () => {
  test('keeps readings and unlocks, and clear forgets both', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    expect(await repo.reading('a:overview:vi:v1')).toBeNull();
    expect(await repo.isUnlocked('a:love')).toBe(false);

    await repo.saveReading('a:overview:vi:v1', '## Tổng quan\nBạn…');
    await repo.unlock('a:love');

    expect(await repo.reading('a:overview:vi:v1')).toBe('## Tổng quan\nBạn…');
    expect(await repo.isUnlocked('a:love')).toBe(true);
    await repo.clear();
    expect(await repo.reading('a:overview:vi:v1')).toBeNull();
    expect(await repo.isUnlocked('a:love')).toBe(false);
  });

  test('keeps at most MAX_VEDIC_READINGS texts but every unlock', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    for (let i = 0; i <= MAX_VEDIC_READINGS + 2; i++) await repo.saveReading(`r${i}`, `text ${i}`);
    await repo.unlock('x:karma');
    let kept = 0;
    for (let i = 0; i <= MAX_VEDIC_READINGS + 2; i++) if ((await repo.reading(`r${i}`)) !== null) kept++;
    expect(kept).toBe(MAX_VEDIC_READINGS);
    expect(await repo.reading(`r${MAX_VEDIC_READINGS + 2}`)).toBe(`text ${MAX_VEDIC_READINGS + 2}`);
    expect(await repo.isUnlocked('x:karma')).toBe(true);
  });
});

describe('HttpAskAi.readVedic', () => {
  test('posts the Vedic request to /v1/vedic and streams the text', async () => {
    let seen: { url: string; body: string } | null = null;
    const client = new HttpAskAi('https://proxy.example/', 'k', async (url, init) => {
      seen = { url, body: init.body };
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          c.enqueue(new TextEncoder().encode('## Hello'));
          c.close();
        },
      });
      return { ok: true, status: 200, body };
    });
    let text = '';
    await client.readVedic({ kind: 'love', language: 'en', chart: 'facts' }, (t) => (text += t), new AbortController().signal);
    expect(seen!.url).toBe('https://proxy.example/v1/vedic');
    expect(JSON.parse(seen!.body)).toEqual({ kind: 'love', language: 'en', chart: 'facts' });
    expect(text).toBe('## Hello');
  });
});

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createJourneyServer } from '../src/app.mjs';

const ubudLegacy = {
  id: 'ubud',
  slug: 'ubud',
  name: 'Ubud',
  regency: 'Gianyar',
  province: 'Bali',
  category: 'Seni',
  etiquette: ['Minta izin sebelum memotret.'],
};

const kotagede = {
  id: 'kotagede',
  slug: 'kotagede',
  name: 'Kotagede',
  regency: 'Kota Yogyakarta',
  province: 'DI Yogyakarta',
  category: 'Kriya',
  etiquette: ['Hormati aturan kunjungan bengkel.'],
  narrative: {
    title: 'Kerajinan perak Kotagede',
    body: 'Tradisi mengolah perak di kawasan Mataram Islam.',
    sourceLabel: 'Dinas Kebudayaan Kota Yogyakarta',
    sourceUrl: 'https://kebudayaan.jogjakota.go.id/page/index/kerajinan-perak-kotagede',
  },
};

const spotNearUbud = {
  slug: 'demo-rumah-tenun',
  title: 'Rumah Tenun Tegal',
  category: 'Culture',
  latitude: -8.52,
  longitude: 115.27,
  review: 'Contoh kunjungan ke studio tenun keluarga untuk melihat proses pewarnaan benang.',
  cost: 'Rp25.000 per orang',
  access: 'Jalan kaki dari jalan desa.',
  etiquette: 'Minta izin sebelum memotret.',
  checked_on: '2026-12-08',
  published_at: '2026-12-08T16:38:38Z',
  rating_average: 4.8,
  rating_count: 5,
  like_count: 3,
};

const spotSawah = {
  ...spotNearUbud,
  slug: 'jalur-sawah-sari',
  title: 'Jalur Sawah Sari',
  category: 'Nature',
  latitude: -8.42,
  longitude: 115.17,
  review: 'Jalur pejalan kaki menyusuri terasering dan saluran irigasi.',
  rating_average: null,
  rating_count: 0,
};

const spotFar = {
  ...spotNearUbud,
  slug: 'pesisir-jauh',
  title: 'Pesisir Jauh',
  latitude: -8.12,
  longitude: 114.6,
};

const successSpots = [spotSawah, spotNearUbud, spotFar];
const successSkills = {
  skills: [
    { code: 'READING', maxLevel: 3 },
    { code: 'WRITING', maxLevel: 2 },
    { code: 'COUNTING', maxLevel: 3 },
    { code: 'INSTRUCTIONS', maxLevel: 2 },
    { code: 'ENGAGEMENT', maxLevel: 1 },
    { code: 'ROUTINE', maxLevel: 1 },
  ],
};

async function serve(t, mock, config = {}) {
  const calls = [];
  const logs = [];
  const server = createJourneyServer({
    nexApiKey: 'test-nex-skills-key',
    ...config,
    logger: { warn: message => logs.push(JSON.parse(message)) },
    fetcher: async (url, options) => {
      calls.push({ url, options });
      assert.equal(options.redirect, 'error');
      return mock?.(url, options, calls)
        ?? Response.json(url.hostname === 'senandika-sunyi.stei.site' ? successSpots
          : url.hostname === 'nex.stei.site' ? successSkills
            : url.pathname.endsWith('/kotagede') ? kotagede : ubudLegacy);
    },
  }).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  return { calls, logs, get: (path = '/api/journeys/ubud', options) => fetch(base + path, options) };
}

test('combines Bali curated spots with Ubud coordinate fallback and NEX family learning prompts', async t => {
  const { get, calls } = await serve(t);
  const [first, second] = await Promise.all([get(), get()]);
  const result = await first.json();
  assert.deepEqual(await second.json(), result);
  assert.equal(result.destinationId, 'ubud');
  assert.equal(result.partners.senandikaSunyi.status, 'available');
  assert.equal(result.partners.senandikaSunyi.source, 'live');
  assert.deepEqual(
    result.partners.senandikaSunyi.data.map(item => [item.slug, item.distanceKm, item.isSample]),
    [['demo-rumah-tenun', 1.67, true], ['jalur-sawah-sari', 14.03, false]],
  );
  assert.equal(result.partners.nex.status, 'available');
  assert.equal(result.partners.nex.source, 'live');
  assert.deepEqual(
    result.partners.nex.data.prompts.map(item => [item.code, item.maxLevel]),
    [['INSTRUCTIONS', 2], ['ENGAGEMENT', 1], ['COUNTING', 3]],
  );
  assert.match(result.partners.nex.data.prompts[0].activity, /Minta izin sebelum memotret/);
  assert.deepEqual(calls.map(call => call.url.hostname), [
    'nusajejak.stei.site', 'senandika-sunyi.stei.site', 'nex.stei.site',
  ]);
  assert.equal(calls[1].url.pathname, '/api/destinations');
  assert.equal(calls[1].options.headers, undefined);
  assert.equal(calls[2].url.pathname, '/api/partner/skills');
  assert.equal(calls[2].options.headers['X-API-Key'], 'test-nex-skills-key');
  await (await get()).json();
  assert.equal(calls.length, 3);
});

test('uses Senandika partner endpoint when SENANDIKA_API_KEY is configured and falls back to cached snapshot when NEX_API_KEY is unset', async t => {
  const { get, calls, logs } = await serve(t, undefined, {
    senandikaApiKey: 'test-senandika-key',
    nexApiKey: '   ',
  });
  const reply = await get();
  const data = await reply.json();
  assert.equal(data.partners.senandikaSunyi.status, 'available');
  assert.equal(data.partners.senandikaSunyi.source, 'live');
  assert.equal(data.partners.nex.status, 'available');
  assert.equal(data.partners.nex.source, 'cached_snapshot');
  assert.equal(data.partners.nex.mitraStatus, 'offline_fallback');
  assert.ok(data.partners.nex.cachedAt);
  assert.ok(data.partners.nex.fallbackNote);
  assert.ok(data.partners.nex.data.prompts.length > 0);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url.pathname, '/api/partner/destinations');
  assert.equal(calls[1].options.headers['X-API-Key'], 'test-senandika-key');
  assert.deepEqual(logs, [{ requestId: reply.headers.get('x-request-id'), upstream: 'nex', reason: 'missing_api_key' }]);
});

for (const [label, status] of [['authentication', 401], ['scope', 403], ['rate limit', 429]]) {
  test('isolates NEX ' + label + ' failures without retrying them, falls back to cached snapshot, and supports strict=true', async t => {
    const { get, calls, logs } = await serve(t, url => url.hostname === 'nex.stei.site'
      ? Response.json({ error: { code: 'DENIED', message: 'secret upstream detail' } }, { status }) : undefined);
    const reply = await get();
    const data = await reply.json();
    assert.equal(data.partners.senandikaSunyi.status, 'available');
    assert.equal(data.partners.senandikaSunyi.source, 'live');
    assert.equal(data.partners.nex.status, 'available');
    assert.equal(data.partners.nex.source, 'cached_snapshot');
    assert.equal(data.partners.nex.mitraStatus, 'offline_fallback');
    assert.equal(calls.length, 3);
    assert.deepEqual(logs, [{ requestId: reply.headers.get('x-request-id'), upstream: 'nex', reason: 'http_' + status }]);

    const strictReply = await get('/api/journeys/ubud?strict=true');
    const strictData = await strictReply.json();
    assert.equal(strictData.partners.nex.status, 'unavailable');
    assert.equal(strictData.partners.nex.source, 'unavailable');
    assert.equal(strictData.partners.nex.data, null);
  });
}

test('retries one temporary gateway failure and returns empty when no Bali spots are within radius', async t => {
  const { get, calls } = await serve(t, (url, _options, seen) => {
    if (url.hostname !== 'senandika-sunyi.stei.site') return undefined;
    if (seen.filter(item => item.url.hostname === url.hostname).length === 1) return new Response('offline', { status: 503 });
    return Response.json([spotFar]);
  });
  const result = await (await get()).json();
  assert.equal(result.partners.senandikaSunyi.status, 'empty');
  assert.deepEqual(result.partners.senandikaSunyi.data, []);
  assert.equal(result.partners.nex.status, 'available');
  assert.equal(calls.length, 4);
});

test('marks Senandika Sunyi as no_coverage outside Bali without calling it and does not cache malformed NEX payloads', async t => {
  const { get, calls } = await serve(t, (url, _options, seen) => {
    if (url.hostname === 'nex.stei.site' && seen.filter(item => item.url.hostname === url.hostname).length === 1) {
      return Response.json({ skills: [] });
    }
    return undefined;
  });
  const first = await (await get('/api/journeys/kotagede')).json();
  assert.equal(first.partners.senandikaSunyi.status, 'no_coverage');
  assert.equal(first.partners.nex.status, 'available');
  assert.equal(first.partners.nex.source, 'cached_snapshot');
  const second = await (await get('/api/journeys/kotagede')).json();
  assert.equal(second.partners.senandikaSunyi.status, 'no_coverage');
  assert.equal(second.partners.nex.status, 'available');
  assert.equal(second.partners.nex.source, 'live');
  assert.equal(calls.filter(call => call.url.hostname === 'senandika-sunyi.stei.site').length, 0);
  assert.equal(calls.length, 3);
});

test('timeouts and invalid partner data fall back to cached snapshots and honor strict=true', async t => {
  const { get } = await serve(t, (url, { signal }) => {
    if (url.hostname === 'senandika-sunyi.stei.site') return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    if (url.hostname === 'nex.stei.site') return Response.json({ skills: [{ code: 'UNKNOWN', maxLevel: 2 }] });
    return undefined;
  });
  const response = await get();
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.destinationId, 'ubud');
  assert.equal(result.partners.senandikaSunyi.status, 'available');
  assert.equal(result.partners.senandikaSunyi.source, 'cached_snapshot');
  assert.equal(result.partners.senandikaSunyi.mitraStatus, 'offline_fallback');
  assert.ok(result.partners.senandikaSunyi.data.length > 0);
  assert.equal(result.partners.nex.status, 'available');
  assert.equal(result.partners.nex.source, 'cached_snapshot');
  assert.equal(result.partners.nex.mitraStatus, 'offline_fallback');
  assert.ok(result.partners.nex.data.prompts.length > 0);

  const strict = await (await get('/api/journeys/ubud?strict=true')).json();
  assert.equal(strict.partners.senandikaSunyi.status, 'unavailable');
  assert.equal(strict.partners.nex.status, 'unavailable');
});

test('rejects invalid route input before calling upstreams and returns truthful Culture errors', async t => {
  const { get, calls } = await serve(t, () => Response.json({ error: 'missing' }, { status: 404 }));
  const invalid = await get('/api/journeys/%2f%2fexample.com');
  assert.equal(invalid.status, 404);
  assert.equal(calls.length, 0);
  const response = await get('/api/journeys/ubud', { headers: { Origin: 'http://localhost:8081' } });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.equal((await response.json()).code, 'DESTINATION_NOT_FOUND');
  assert.equal(calls.length, 1);
});

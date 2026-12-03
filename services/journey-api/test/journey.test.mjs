import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createJourneyServer } from '../src/app.mjs';

const now = Date.parse('2026-12-03T03:00:00Z');
const site = { id: 'museum-kaa', name: 'Museum KAA', regency: 'Kota Bandung', province: 'Jawa Barat', latitude: -6.921216, longitude: 107.609597 };
const event = {
  id: 4, title: 'Pertemuan komunitas', description: 'Diskusi budaya', location: 'Bandung, Jawa Barat',
  status: 'published', event_format: 'in_person', starts_at: '2026-12-05T04:00:00Z', ends_at: '2026-12-05T06:00:00Z',
};
const zone = {
  zoneId: 'Z-AA', name: 'Jalan Asia Afrika', lat: -6.9211, lng: 107.6094, totalSlots: 18,
  freeSlots: 6, tariffPerHour: 5000, currency: 'IDR', updatedAt: '2026-12-03T03:00:00Z',
};
const successEvents = { items: [event, { ...event, id: 5, title: 'Acara dummy' },
  { ...event, id: 6, location: 'Bandung Barat, Jawa Barat' },
  { ...event, id: 7, starts_at: '2026-11-29T04:00:00Z', ends_at: '2026-11-29T06:00:00Z' }] };
const successParking = { source: 'ParkirIn', version: 'v1', data: [zone, { ...zone, zoneId: 'Z-FAR', lat: -6.5 }] };

async function serve(t, mock) {
  const calls = [];
  const logs = [];
  const server = createJourneyServer({
    clock: () => now, logger: { warn: message => logs.push(JSON.parse(message)) },
    fetcher: async (url, options) => {
      calls.push(url);
      assert.equal(options.redirect, 'error');
      return mock?.(url, options, calls) ?? Response.json(url.hostname === 'localloop.stei.fun' ? successEvents
        : url.hostname === 'sebatskuy.stei.site' ? successParking : site);
    },
  }).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  return { calls, logs, get: (path = '/api/journeys/museum-kaa', options) => fetch(base + path, options) };
}

test('combines locality-matched events and independently verified nearby parking from fixed upstreams', async t => {
  const { get, calls } = await serve(t);
  const [first, second] = await Promise.all([get(), get()]);
  const result = await first.json();
  assert.deepEqual(await second.json(), result);
  assert.equal(result.destinationId, site.id);
  assert.equal(result.partners.localLoop.status, 'available');
  assert.deepEqual(result.partners.localLoop.data.active.map(item => item.id), [4]);
  assert.deepEqual(result.partners.localLoop.data.archive.map(item => [item.id, item.isSample, item.phase]), [[5, true, 'upcoming'], [7, false, 'past']]);
  assert.equal(result.partners.parkirIn.status, 'available');
  assert.deepEqual(result.partners.parkirIn.data.map(item => [item.id, item.distanceKm]), [['Z-AA', 0.03]]);
  assert.deepEqual(calls.map(url => url.hostname), ['nusajejak.stei.site', 'localloop.stei.fun', 'sebatskuy.stei.site']);
  assert.equal(calls[1].searchParams.get('location'), 'Bandung');
  assert.equal(calls[2].searchParams.get('near'), '-6.921216,107.609597');
  await (await get()).json();
  assert.equal(calls.length, 3);
});

for (const [label, status] of [['authentication', 401], ['rate limit', 429]]) {
  test('isolates LocalLoop ' + label + ' failures without retrying them', async t => {
    const { get, calls, logs } = await serve(t, url => url.hostname === 'localloop.stei.fun'
      ? Response.json({ secret: 'upstream body' }, { status }) : undefined);
    const reply = await get();
    const data = await reply.json();
    assert.equal(data.partners.localLoop.status, 'unavailable');
    assert.equal(data.partners.parkirIn.status, 'available');
    assert.equal(calls.length, 3);
    assert.deepEqual(logs, [{ requestId: reply.headers.get('x-request-id'), upstream: 'localLoop', reason: 'http_' + status }]);
  });
}

test('retries one temporary gateway failure and skips unmatchable records', async t => {
  const { get, calls } = await serve(t, (url, _options, seen) => {
    if (url.hostname !== 'localloop.stei.fun') return undefined;
    if (seen.filter(item => item.hostname === url.hostname).length === 1) return new Response('offline', { status: 503 });
    return Response.json({ items: [{ ...event, location: 'Bandung Barat, Jawa Barat' }] });
  });
  const result = await (await get()).json();
  assert.equal(result.partners.localLoop.status, 'empty');
  assert.deepEqual(result.partners.localLoop.data, { active: [], archive: [] });
  assert.equal(calls.length, 4);
});

test('distinguishes coverage gaps from an invalid response and does not cache malformed payloads', async t => {
  const { get, calls } = await serve(t, (url, _options, seen) => {
    if (url.hostname === 'nusajejak.stei.site') return Response.json({ ...site, latitude: undefined, longitude: undefined });
    if (url.hostname === 'localloop.stei.fun' && seen.filter(item => item.hostname === url.hostname).length === 1) {
      return Response.json({ items: [null] });
    }
    return undefined;
  });
  const first = await (await get()).json();
  assert.equal(first.partners.localLoop.status, 'unavailable');
  assert.equal(first.partners.parkirIn.status, 'no_coverage');
  const second = await (await get()).json();
  assert.equal(second.partners.localLoop.status, 'available');
  assert.equal(calls.length, 3);
});

test('timeouts and invalid partner data preserve a core response for a two-provider outage', async t => {
  const { get } = await serve(t, (url, { signal }) => {
    if (url.hostname === 'localloop.stei.fun') return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    if (url.hostname === 'sebatskuy.stei.site') return Response.json({ ...successParking, data: [{ ...zone, freeSlots: 25 }] });
    return undefined;
  });
  const response = await get();
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.destinationId, site.id);
  assert.equal(result.partners.localLoop.status, 'unavailable');
  assert.equal(result.partners.parkirIn.status, 'unavailable');
});

test('rejects invalid route input before calling upstreams and returns truthful Culture errors', async t => {
  const { get, calls } = await serve(t, () => Response.json({ error: 'missing' }, { status: 404 }));
  const invalid = await get('/api/journeys/%2f%2fexample.com');
  assert.equal(invalid.status, 404);
  assert.equal(calls.length, 0);
  const response = await get('/api/journeys/museum-kaa', { headers: { Origin: 'http://localhost:8081' } });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.equal((await response.json()).code, 'DESTINATION_NOT_FOUND');
  assert.equal(calls.length, 1);
});

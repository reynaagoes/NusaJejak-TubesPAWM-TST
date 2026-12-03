import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { destinationSchema, localLoopEvents, nearbyParking, sources } from './partners.mjs';

const bodyLimit = 512 * 1024;
const validId = /^[a-z0-9][a-z0-9-]{0,95}$/;

class UpstreamError extends Error {
  constructor(kind) {
    super(kind);
    this.kind = kind;
  }
}

function createReader(fetcher, allowedOrigins) {
  const cache = new Map();
  const pending = new Map();
  // Cache successful source payloads independently. Availability expires sooner than event discovery.
  return async function read(url, ttl, schema) {
    if (!allowedOrigins.has(url.origin)) throw new UpstreamError('host');
    const key = url.href;
    const cached = cache.get(key);
    if (cached?.expiresAt > Date.now()) return cached.payload;
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 24) throw new UpstreamError('busy');

    async function download() {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await fetcher(url, { signal: AbortSignal.timeout(2000), redirect: 'error' });
        if (attempt === 0 && [502, 503, 504].includes(response.status)) {
          await response.body?.cancel();
          await new Promise(resolve => setTimeout(resolve, 120));
          continue;
        }
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json') || !response.body) {
          await response.body?.cancel();
          if (!response.ok) throw new UpstreamError('http_' + response.status);
          throw new UpstreamError('invalid_response');
        }
        const stream = response.body.getReader();
        const decoder = new TextDecoder('utf-8', { fatal: true });
        let text = '';
        let size = 0;
        try {
          for (;;) {
            const { done, value } = await stream.read();
            if (done) break;
            size += value.byteLength;
            if (size > bodyLimit) throw new UpstreamError('body_limit');
            text += decoder.decode(value, { stream: true });
          }
          return schema.parse(JSON.parse(text + decoder.decode()));
        } catch (error) {
          await stream.cancel().catch(() => {});
          throw error;
        } finally {
          stream.releaseLock();
        }
      }
    }

    const job = download().then(payload => {
      cache.delete(key);
      if (cache.size >= 256) cache.delete(cache.keys().next().value);
      cache.set(key, { payload, expiresAt: Date.now() + ttl });
      return payload;
    }).finally(() => pending.delete(key));
    pending.set(key, job);
    return job;
  };
}

function cultureOrigin(value) {
  const url = new URL(value);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
    || url.username || url.password || url.search || url.hash || !['/', '/api', '/api/'].includes(url.pathname)) {
    throw new Error('CULTURE_API_URL must be an HTTPS origin or local loopback HTTP origin.');
  }
  return url.origin;
}

const outcome = (source, result, hasItems) => {
  if (result.status === 'rejected') return { ...source, status: 'unavailable', data: null };
  if (result.value === null) return { ...source, status: 'no_coverage', data: null };
  return { ...source, status: hasItems(result.value) ? 'available' : 'empty', data: result.value };
};

export function createJourneyServer({
  cultureUrl = 'https://nusajejak.stei.site', webOrigin = 'http://localhost:8081',
  fetcher = fetch, clock = Date.now, logger = console,
} = {}) {
  const origin = cultureOrigin(cultureUrl);
  const read = createReader(fetcher, new Set([origin, 'https://localloop.stei.fun', 'https://sebatskuy.stei.site']));
  return createServer(async (req, res) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Cache-Control', 'no-store');
    if (req.headers.origin === webOrigin) res.setHeader('Access-Control-Allow-Origin', webOrigin);
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return send(405, { error: 'Gunakan GET.', code: 'METHOD_NOT_ALLOWED' });
    }
    if (req.url === '/health') return send(200, { status: 'ok' });
    const id = req.url?.match(/^\/api\/journeys\/([^/?]+)$/)?.[1];
    if (!id || !validId.test(id)) return send(404, { error: 'Jejak tidak ditemukan.', code: 'ROUTE_NOT_FOUND' });
    let destination;
    try {
      destination = await read(new URL('/api/destinations/' + id, origin), 60_000, destinationSchema);
    } catch (error) {
      if (error.kind === 'http_404') return send(404, { error: 'Destinasi tidak ditemukan.', code: 'DESTINATION_NOT_FOUND' });
      logger.warn(JSON.stringify({ requestId, upstream: 'culture', reason: error.kind ?? error.name }));
      return send(502, { error: 'Katalog budaya belum dapat dimuat.', code: 'CULTURE_UNAVAILABLE' });
    }
    const [events, parking] = await Promise.allSettled([
      localLoopEvents((url, schema) => read(url, 300_000, schema), destination, clock()),
      nearbyParking((url, schema) => read(url, 30_000, schema), destination),
    ]);
    for (const [upstream, result] of [['localLoop', events], ['parkirIn', parking]]) {
      if (result.status === 'rejected') {
        logger.warn(JSON.stringify({ requestId, upstream, reason: result.reason.kind ?? result.reason.name }));
      }
    }
    return send(200, {
      destinationId: destination.id,
      partners: {
        localLoop: outcome(sources.localLoop, events, result => result.active.length || result.archive.length),
        parkirIn: outcome(sources.parkirIn, parking, result => result.length > 0),
      },
    });
  });
}

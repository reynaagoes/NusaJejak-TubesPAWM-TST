import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { destinationSchema, nexLearningGuide, senandikaSpots, sources } from './partners.mjs';
import { FALLBACK_NOTE, getNexSnapshot, getSenandikaSnapshot, SNAPSHOT_CACHED_AT } from './snapshots.mjs';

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
  // Cache successful source payloads independently per URL and auth mode.
  return async function read(url, ttl, schema, headers) {
    if (!allowedOrigins.has(url.origin)) throw new UpstreamError('host');
    const hasKey = Boolean(headers?.['X-API-Key']);
    const key = url.href + (hasKey ? '#key' : '#pub');
    const cached = cache.get(key);
    if (cached?.expiresAt > Date.now()) return cached.payload;
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 24) throw new UpstreamError('busy');

    async function download() {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const init = {
          ...(headers ? { headers } : {}),
          signal: AbortSignal.timeout(4500),
          redirect: 'error',
        };
        const response = await fetcher(url, init);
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

function validatedOrigin(value, label) {
  const url = new URL(value);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
    || url.username || url.password || url.search || url.hash || !['/', '/api', '/api/'].includes(url.pathname)) {
    throw new Error(`${label} must be an HTTPS origin or local loopback HTTP origin.`);
  }
  return url.origin;
}

const outcome = (source, result, hasItems, { strict = false, getSnapshot } = {}) => {
  if (result.status === 'rejected') {
    if (!strict && getSnapshot) {
      const snapshotData = getSnapshot();
      if (snapshotData === null) {
        return { ...source, status: 'no_coverage', source: 'live', data: null };
      }
      return {
        ...source,
        status: hasItems(snapshotData) ? 'available' : 'empty',
        source: 'cached_snapshot',
        mitraStatus: 'offline_fallback',
        cachedAt: SNAPSHOT_CACHED_AT,
        fallbackNote: FALLBACK_NOTE,
        data: snapshotData,
      };
    }
    return { ...source, status: 'unavailable', source: 'unavailable', data: null };
  }
  if (result.value === null) return { ...source, status: 'no_coverage', source: 'live', data: null };
  return { ...source, status: hasItems(result.value) ? 'available' : 'empty', source: 'live', data: result.value };
};

export function createJourneyHandler({
  cultureUrl,
  senandikaUrl,
  nexUrl,
  senandikaApiKey = '',
  nexApiKey = '',
  webOrigin,
  fetcher = fetch,
  logger = console,
} = {}) {
  const origin = validatedOrigin(cultureUrl?.trim() || 'https://nusajejak.stei.site', 'CULTURE_API_URL');
  const senandikaOrigin = validatedOrigin(senandikaUrl?.trim() || 'https://senandika-sunyi.stei.site', 'SENANDIKA_API_URL');
  const nexOrigin = validatedOrigin(nexUrl?.trim() || 'https://nex.stei.site', 'NEX_API_URL');
  const allowedWebOrigin = webOrigin?.trim() || 'http://localhost:8081';
  const read = createReader(fetcher, new Set([origin, senandikaOrigin, nexOrigin]));

  return async (req, res) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Cache-Control', 'no-store');
    if (req.headers.origin === allowedWebOrigin) res.setHeader('Access-Control-Allow-Origin', allowedWebOrigin);
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return send(405, { error: 'Gunakan GET.', code: 'METHOD_NOT_ALLOWED' });
    }
    let pathname = '/';
    let strict = false;
    try {
      const rawUrl = req.url ?? '/';
      const parsed = /^https?:\/\//i.test(rawUrl) ? new URL(rawUrl) : new URL(rawUrl, 'http://localhost');
      pathname = parsed.pathname;
      strict = parsed.searchParams.get('strict') === 'true';
    } catch {
      return send(404, { error: 'Jejak tidak ditemukan.', code: 'ROUTE_NOT_FOUND' });
    }
    if (pathname === '/health' || pathname === '/api/health') return send(200, { status: 'ok' });
    const id = pathname.match(/^\/api\/journeys\/([^/]+)$/)?.[1];
    if (!id || !validId.test(id)) return send(404, { error: 'Jejak tidak ditemukan.', code: 'ROUTE_NOT_FOUND' });
    let destination;
    try {
      destination = await read(new URL('/api/destinations/' + id, origin), 60_000, destinationSchema);
    } catch (error) {
      if (error.kind === 'http_404') return send(404, { error: 'Destinasi tidak ditemukan.', code: 'DESTINATION_NOT_FOUND' });
      logger.warn(JSON.stringify({ requestId, upstream: 'culture', reason: error.kind ?? error.name }));
      return send(502, { error: 'Katalog budaya belum dapat dimuat.', code: 'CULTURE_UNAVAILABLE' });
    }
    const [spots, learning] = await Promise.allSettled([
      senandikaSpots((url, schema, headers) => read(url, 300_000, schema, headers), destination, {
        origin: senandikaOrigin,
        apiKey: senandikaApiKey,
      }),
      nexLearningGuide((url, schema, headers) => read(url, 600_000, schema, headers), destination, {
        origin: nexOrigin,
        apiKey: nexApiKey,
      }),
    ]);
    for (const [upstream, result] of [['senandikaSunyi', spots], ['nex', learning]]) {
      if (result.status === 'rejected') {
        logger.warn(JSON.stringify({ requestId, upstream, reason: result.reason.kind ?? result.reason.name }));
      }
    }
    return send(200, {
      destinationId: destination.id,
      partners: {
        senandikaSunyi: outcome(sources.senandikaSunyi, spots, result => result.length > 0, {
          strict,
          getSnapshot: () => getSenandikaSnapshot(destination),
        }),
        nex: outcome(sources.nex, learning, result => result.prompts.length > 0, {
          strict,
          getSnapshot: () => getNexSnapshot(destination),
        }),
      },
    });
  };
}

export function createJourneyServer(options = {}) {
  return createServer(createJourneyHandler(options));
}

export default createJourneyHandler({
  cultureUrl: process.env.CULTURE_API_URL,
  senandikaUrl: process.env.SENANDIKA_API_URL,
  nexUrl: process.env.NEX_API_URL,
  senandikaApiKey: process.env.SENANDIKA_API_KEY,
  nexApiKey: process.env.NEX_API_KEY,
  webOrigin: process.env.WEB_ORIGIN,
});

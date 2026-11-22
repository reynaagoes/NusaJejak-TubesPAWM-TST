import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import express, { type ErrorRequestHandler, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { destinations, events } from './catalog.ts';
import { availability, registrationSchema } from './domain.ts';
import type { createStore } from './store.ts';

const loginSchema = z.object({ email: z.string().trim().email().max(120).toLowerCase(), password: z.string().min(8).max(128) }).strict();
const hash = (value: string) => createHash('sha256').update(value).digest();
const matches = (value: string, expected: string) => timingSafeEqual(hash(value), hash(expected));

function sendError(res: Response, status: number, code: string, error: string, fields?: Record<string, string[] | undefined>) {
  return res.status(status).json({ error, code, ...(fields ? { fields } : {}) });
}

const requireJson: RequestHandler = (req, res, next) => {
  if (!req.is('application/json')) return sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Gunakan Content-Type application/json.');
  next();
};

export function createApp(store: ReturnType<typeof createStore>, config: { email?: string; password?: string; webOrigin?: string } = {}) {
  const app = express();
  const sessions = new Map<string, number>();
  const eventSummary = (event: typeof events[number]) => ({ ...event, ...availability(event, store.count(event.id)),
    destination: destinations.find(destination => destination.id === event.destinationId) });
  const published = () => events.filter(event => event.status === 'PUBLISHED').sort((a, b) => a.startAt.localeCompare(b.startAt));
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.vary('Origin');
    if (config.webOrigin && req.get('Origin') === config.webOrigin) {
      res.set({ 'Access-Control-Allow-Origin': config.webOrigin, 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/ready', (_req, res) => {
    try {
      store.check();
      res.json({ status: 'ready' });
    } catch {
      sendError(res, 503, 'NOT_READY', 'Penyimpanan belum siap.');
    }
  });
  app.post('/api/auth/login', requireJson, (req, res) => {
    const input = loginSchema.safeParse(req.body);
    if (!input.success) return sendError(res, 400, 'INVALID_LOGIN', 'Email atau kata sandi tidak valid.');
    if (!config.email || !config.password) return sendError(res, 503, 'LOGIN_UNAVAILABLE', 'Akun demo belum dikonfigurasi.');
    if (input.data.email !== config.email || !matches(input.data.password, config.password)) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Email atau kata sandi salah.');
    }
    const now = Date.now();
    for (const [token, expiry] of sessions) if (expiry <= now) sessions.delete(token);
    if (sessions.size >= 100) return sendError(res, 429, 'SESSION_LIMIT', 'Sesi demo penuh. Coba lagi nanti.');
    const token = randomBytes(32).toString('hex');
    sessions.set(token, now + 3_600_000);
    res.set('Cache-Control', 'no-store').json({ token, email: config.email });
  });
  app.get('/api/events', (req, res) => {
    const filters = z.object({ destinationId: z.string().min(1).optional(), upcoming: z.enum(['true', 'false']).optional() }).strict().safeParse(req.query);
    if (!filters.success) return sendError(res, 400, 'INVALID_FILTER', 'Filter kegiatan tidak valid.');
    const { destinationId, upcoming } = filters.data;
    const items = published().filter(event => (!destinationId || event.destinationId === destinationId)
      && (upcoming !== 'true' || Date.parse(event.endAt) >= Date.now())).map(eventSummary);
    res.json({ items });
  });
  app.get('/api/events/:id', (req, res) => {
    const event = events.find(item => item.id === req.params.id && item.status !== 'DRAFT');
    if (!event) return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    res.json(eventSummary(event));
  });
  app.get('/api/destinations', (_req, res) => res.json({ items: destinations }));
  app.get('/api/destinations/:id', (req, res) => {
    const destination = destinations.find(item => item.id === req.params.id || item.slug === req.params.id);
    if (!destination) return sendError(res, 404, 'DESTINATION_NOT_FOUND', 'Destinasi tidak ditemukan.');
    res.json({ ...destination, events: published().filter(event => event.destinationId === destination.id).map(eventSummary) });
  });
  app.post('/api/events/:id/register', requireJson, (req, res) => {
    const token = req.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token || (sessions.get(token) ?? 0) <= Date.now() || !config.email) {
      return sendError(res, 401, 'SESSION_REQUIRED', 'Silakan masuk kembali.');
    }
    const input = registrationSchema.safeParse(req.body);
    if (!input.success) return sendError(res, 400, 'INVALID_REGISTRATION', 'Data peserta tidak valid.', input.error.flatten().fieldErrors);
    const event = events.find(item => item.id === req.params.id && item.status !== 'DRAFT');
    if (!event) return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    const result = store.register(event, config.email, input.data);
    if (result.error) return sendError(res, 409, 'REGISTRATION_CONFLICT', result.error);
    res.set('Cache-Control', 'no-store').status(201).json(result);
  });
  app.use((_req, res) => sendError(res, 404, 'ROUTE_NOT_FOUND', 'Endpoint tidak ditemukan.'));
  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Permintaan terlalu besar.');
    if (error.status === 400) return sendError(res, 400, 'INVALID_JSON', 'Permintaan JSON tidak valid.');
    if (error.status === 415) return sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Format JSON tidak didukung.');
    if (error.code === 'ERR_SQLITE_ERROR' && [5, 6].includes(Number(error.errcode) & 255)) {
      return sendError(res.set('Retry-After', '1'), 503, 'STORAGE_BUSY', 'Penyimpanan sibuk. Coba lagi.');
    }
    console.error('Culture API unexpected error:', error.code ?? error.name);
    sendError(res, 500, 'INTERNAL_ERROR', 'Kesalahan server.');
  };
  app.use(handleError);
  return app;
}

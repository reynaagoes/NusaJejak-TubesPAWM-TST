import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import express, { type ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { destinations, events } from './catalog.ts';
import { availability, registrationSchema } from './domain.ts';
import type { createStore } from './store.ts';

const loginSchema = z.object({ email: z.string().trim().email().max(120).toLowerCase(), password: z.string().min(8).max(128) }).strict();
const hash = (value: string) => createHash('sha256').update(value).digest();
const matches = (value: string, expected: string) => timingSafeEqual(hash(value), hash(expected));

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
      res.status(503).json({ status: 'unavailable' });
    }
  });
  app.post('/api/auth/login', (req, res) => {
    const input = loginSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: 'Email atau kata sandi tidak valid.' });
    if (!config.email || !config.password) return res.status(503).json({ error: 'Akun demo belum dikonfigurasi.' });
    if (input.data.email !== config.email || !matches(input.data.password, config.password)) {
      return res.status(401).json({ error: 'Email atau kata sandi salah.' });
    }
    const now = Date.now();
    for (const [token, expiry] of sessions) if (expiry <= now) sessions.delete(token);
    if (sessions.size >= 100) return res.status(429).json({ error: 'Sesi demo penuh. Coba lagi nanti.' });
    const token = randomBytes(32).toString('hex');
    sessions.set(token, now + 3_600_000);
    res.set('Cache-Control', 'no-store').json({ token, email: config.email });
  });
  app.get('/api/events', (req, res) => {
    const filters = z.object({ destinationId: z.string().min(1).optional(), upcoming: z.enum(['true', 'false']).optional() }).strict().safeParse(req.query);
    if (!filters.success) return res.status(400).json({ error: 'Filter kegiatan tidak valid.' });
    const { destinationId, upcoming } = filters.data;
    const items = published().filter(event => (!destinationId || event.destinationId === destinationId)
      && (upcoming !== 'true' || Date.parse(event.endAt) >= Date.now())).map(eventSummary);
    res.json({ items });
  });
  app.get('/api/events/:id', (req, res) => {
    const event = events.find(item => item.id === req.params.id && item.status !== 'DRAFT');
    if (!event) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    res.json(eventSummary(event));
  });
  app.get('/api/destinations', (_req, res) => res.json({ items: destinations }));
  app.get('/api/destinations/:id', (req, res) => {
    const destination = destinations.find(item => item.id === req.params.id || item.slug === req.params.id);
    if (!destination) return res.status(404).json({ error: 'Destinasi tidak ditemukan.' });
    res.json({ ...destination, events: published().filter(event => event.destinationId === destination.id).map(eventSummary) });
  });
  app.post('/api/events/:id/register', (req, res) => {
    const token = req.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token || (sessions.get(token) ?? 0) <= Date.now() || !config.email) {
      return res.status(401).json({ error: 'Silakan masuk kembali.' });
    }
    const input = registrationSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: 'Data peserta tidak valid.', fields: input.error.flatten().fieldErrors });
    const event = events.find(item => item.id === req.params.id && item.status !== 'DRAFT');
    if (!event) return res.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    const result = store.register(event, config.email, input.data);
    if (result.error) return res.status(409).json({ error: result.error });
    res.set('Cache-Control', 'no-store').status(201).json(result);
  });
  app.use((_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) return res.status(413).json({ error: 'Permintaan terlalu besar.' });
    if (error.status === 400) return res.status(400).json({ error: 'JSON tidak valid.' });
    console.error(error);
    res.status(500).json({ error: 'Kesalahan server.' });
  };
  app.use(handleError);
  return app;
}

import express, { type ErrorRequestHandler, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { createAuth, requirePartnerApiKey } from './auth.ts';
import { catalog, destinationCard, destinations, type CulturalEvent } from './catalog.ts';
import { availability, profileUpdateSchema, registrationSchema, userRatingSchema } from './domain.ts';
import { createDocsRouter } from './openapi.ts';
import type { createStore } from './store.ts';

function sendError(res: Response, status: number, code: string, error: string, fields?: Record<string, string[] | undefined>) {
  return res.status(status).json({ error, code, ...(fields ? { fields } : {}) });
}

const requireJson: RequestHandler = (req, res, next) => {
  if (!req.is('application/json')) return sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Gunakan Content-Type application/json.');
  next();
};

export function createApp(
  store: ReturnType<typeof createStore>,
  config: { email?: string; password?: string; webOrigin?: string; partnerApiKeys?: string; demoResetToken?: boolean } = {},
) {
  const app = express();
  const auth = createAuth(store, config);
  const eventSummary = (event: CulturalEvent, now: number) => {
    const destination = catalog.getDestination(event.destinationId);
    if (!destination) throw new Error('Event destination is missing from the catalog.');
    return { ...event, ...availability(event, store.count(event.id), now), destination: destinationCard(destination) };
  };
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.vary('Origin');
    if (config.webOrigin && req.get('Origin') === config.webOrigin) {
      res.set({ 'Access-Control-Allow-Origin': config.webOrigin, 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS' });
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));

  app.get(['/health', '/api/health'], (_req, res) => res.json({ status: 'ok' }));
  app.get(['/ready', '/api/ready'], (_req, res) => {
    try {
      store.check();
      res.json({ status: 'ready' });
    } catch {
      sendError(res, 503, 'NOT_READY', 'Penyimpanan belum siap.');
    }
  });
  app.use('/api', createDocsRouter());
  app.use('/api/auth', auth.router);
  app.get('/api/events', (req, res) => {
    const filters = z.object({ destinationId: z.string().min(1).optional(), upcoming: z.enum(['true', 'false']).optional() }).strict().safeParse(req.query);
    if (!filters.success) return sendError(res, 400, 'INVALID_FILTER', 'Filter kegiatan tidak valid.');
    const { destinationId, upcoming } = filters.data;
    const now = Date.now();
    const items = catalog.listEvents(destinationId, upcoming === 'true', now).map(event => eventSummary(event, now));
    res.json({ items });
  });
  app.get('/api/events/:id', (req, res) => {
    const event = catalog.getEvent(req.params.id);
    if (!event || event.status === 'DRAFT') return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    res.json(eventSummary(event, Date.now()));
  });
  const listDestinations: RequestHandler = (_req, res) => res.json({ items: destinations.map(destinationCard) });
  app.get('/api/destinations', listDestinations);
  app.get('/api/partner/destinations', requirePartnerApiKey(config.partnerApiKeys), listDestinations);
  app.get('/api/destinations/:id', (req, res) => {
    const destination = catalog.getDestination(req.params.id);
    if (!destination) return sendError(res, 404, 'DESTINATION_NOT_FOUND', 'Destinasi tidak ditemukan.');
    const now = Date.now();
    res.json({ ...destination, events: catalog.listEvents(destination.id).map(event => eventSummary(event, now)) });
  });
  app.post<{ id: string }>('/api/events/:id/register', requireJson, (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const input = registrationSchema.safeParse(req.body);
    if (!input.success) return sendError(res, 400, 'INVALID_REGISTRATION', 'Data peserta tidak valid.', input.error.flatten().fieldErrors);
    const event = catalog.getEvent(req.params.id);
    if (!event || event.status === 'DRAFT') return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    const result = store.register(event, session.email, input.data);
    if (result.error) return sendError(res, 409, 'REGISTRATION_CONFLICT', result.error);
    res.set('Cache-Control', 'no-store').status(201).json(result);
  });

  app.get('/api/profile', (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const profile = store.profile.getOwn(session.email, session.fullName ?? 'Akun Demo');
    if (!profile) return sendError(res, 404, 'PROFILE_NOT_FOUND', 'Profil tidak ditemukan.');
    res.set('Cache-Control', 'no-store').json(profile);
  });

  app.patch('/api/profile', requireJson, (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const input = profileUpdateSchema.safeParse(req.body);
    if (!input.success) {
      return sendError(res, 400, 'INVALID_PROFILE', 'Data profil tidak valid.', input.error.flatten().fieldErrors);
    }
    const updated = store.profile.updateOwn(session.email, input.data, session.fullName ?? 'Akun Demo');
    if (!updated) return sendError(res, 404, 'PROFILE_NOT_FOUND', 'Profil tidak ditemukan.');
    res.set('Cache-Control', 'no-store').json(updated);
  });

  app.get('/api/users/:id', (req, res) => {
    const profile = store.profile.getPublic(req.params.id);
    if (!profile) return sendError(res, 404, 'USER_NOT_FOUND', 'Profil peserta tidak ditemukan.');
    res.json(profile);
  });

  app.get('/api/events/:id/participants', (req, res) => {
    const event = catalog.getEvent(req.params.id);
    if (!event || event.status === 'DRAFT') return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    const session = auth.authenticate(req.get('Authorization'));
    const data = store.social.listEventParticipants(event.id, session?.email);
    res.set('Cache-Control', 'no-store').json({ eventId: event.id, ...data });
  });

  app.post<{ id: string }>('/api/events/:id/ratings', requireJson, (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const input = userRatingSchema.safeParse(req.body);
    if (!input.success) {
      return sendError(res, 400, 'INVALID_RATING', 'Data rating tidak valid.', input.error.flatten().fieldErrors);
    }
    const event = catalog.getEvent(req.params.id);
    if (!event || event.status === 'DRAFT') return sendError(res, 404, 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
    const result = store.social.submitRating(event.id, session.email, input.data.targetUserId, input.data.score, input.data.comment ?? '');
    if (result.status !== 201) return sendError(res, result.status, result.code, result.error);
    res.set('Cache-Control', 'no-store').status(201).json({ rating: result.rating, targetSummary: result.targetSummary });
  });

  app.get('/api/subscriptions/plus', (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const profile = store.profile.getOwn(session.email, session.fullName ?? 'Akun Demo');
    if (!profile) return sendError(res, 404, 'PROFILE_NOT_FOUND', 'Profil tidak ditemukan.');
    res.set('Cache-Control', 'no-store').json({
      plan: {
        code: 'NUSAJEJAK_PLUS',
        name: 'NusaJejak+',
        amountIdr: 29000,
        perks: [
          'Lencana pendukung NusaJejak+ pada profil dan daftar sesi',
          'Ringkasan prioritas kegiatan & kuota terbatas',
          'Mendukung pelestari budaya lokal (tidak memengaruhi Badge Tier reputasi)',
        ],
      },
      subscriptionTier: profile.subscriptionTier,
      subscriptionStartedAt: profile.subscriptionStartedAt,
      orders: profile.subscriptionOrders,
    });
  });

  app.post('/api/subscriptions/plus', (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const activated = store.subscription.activatePlus(session.email, session.fullName ?? 'Akun Demo');
    res.set('Cache-Control', 'no-store').status(201).json(activated);
  });

  app.delete('/api/subscriptions/plus', (req, res) => {
    const session = auth.authenticate(req.get('Authorization'));
    if (!session) return res.status(401).json(auth.sessionRequired);
    const profile = store.subscription.cancelPlus(session.email, session.fullName ?? 'Akun Demo');
    res.set('Cache-Control', 'no-store').json({ subscriptionTier: profile?.subscriptionTier ?? 'FREE', profile });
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

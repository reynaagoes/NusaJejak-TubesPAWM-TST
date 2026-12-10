import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { createStore } from './store.ts';

const email = z.string().trim().email().max(120).toLowerCase();
const login = z.object({ email, password: z.string().min(8).max(128) }).strict();
const signup = z.object({ email, fullName: z.string().trim().min(2).max(80), password: z.string().min(12).max(128) }).strict();
const forgotPassword = z.object({ email }).strict();
const resetPassword = z.object({
  email,
  token: z.string().trim().min(1).max(128),
  newPassword: z.string().min(8).max(128),
}).strict();
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const sessionTtl = 3_600_000;
const resetTtl = 900_000;
const limitWindow = 300_000;

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N: 2 ** 14, r: 8, p: 5, maxmem: 32 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export function createAuth(store: ReturnType<typeof createStore>, demo: { email?: string; password?: string; demoResetToken?: boolean }) {
  const router = Router();
  const attempts = new Map<string, { count: number; expires: number }>();
  const dummySalt = randomBytes(16).toString('hex');
  let busy = false;

  function retryAfter(address: string, now: number) {
    if (busy) return 2;
    for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
    const entry = attempts.get(address);
    if (entry && entry.count >= 8) return Math.ceil((entry.expires - now) / 1000);
    if (!entry && attempts.size >= 512) return limitWindow / 1000;
    attempts.set(address, { count: (entry?.count ?? 0) + 1, expires: entry?.expires ?? now + limitWindow });
    return 0;
  }

  function tokenHash(header: string | undefined) {
    const token = header?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    return token && digest(token);
  }

  function authenticate(header: string | undefined) {
    const hash = tokenHash(header);
    const session = hash && store.auth.session(hash, Date.now());
    return session && (session.fullName !== null || (session.email === demo.email && demo.password)) ? session : null;
  }

  const sessionRequired = { error: 'Silakan masuk kembali.', code: 'SESSION_REQUIRED' };
  const limited = { error: 'Terlalu banyak percobaan. Coba lagi nanti.', code: 'AUTH_LIMIT' };
  const jsonOnly = { error: 'Gunakan Content-Type application/json.', code: 'UNSUPPORTED_MEDIA_TYPE' };

  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  router.post('/register', async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json(jsonOnly);
    const input = signup.safeParse(req.body);
    if (!input.success) return res.status(400).json({
      error: 'Data akun tidak valid.', code: 'INVALID_SIGNUP', fields: input.error.flatten().fieldErrors,
    });
    const { email, fullName, password } = input.data;
    const delay = retryAfter(email, Date.now());
    if (delay) return res.set('Retry-After', String(delay)).status(429).json(limited);
    busy = true;
    try {
      const salt = randomBytes(16).toString('hex');
      const hash = (await derive(password, salt)).toString('hex');
      if (email === demo.email || !store.auth.addUser(email, fullName, salt, hash)) {
        return res.status(409).json({ error: 'Email sudah digunakan.', code: 'EMAIL_IN_USE' });
      }
      return res.status(201).json({ email, fullName });
    } finally {
      busy = false;
    }
  });

  router.post('/login', async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json(jsonOnly);
    const input = login.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: 'Email atau kata sandi tidak valid.', code: 'INVALID_LOGIN' });
    const { email, password } = input.data;
    const delay = retryAfter(email, Date.now());
    if (delay) return res.set('Retry-After', String(delay)).status(429).json(limited);
    busy = true;
    try {
      const user = store.auth.user(email);
      const key = await derive(password, user?.salt ?? dummySalt);
      const valid = email === demo.email && demo.password
        ? timingSafeEqual(Buffer.from(digest(password), 'hex'), Buffer.from(digest(demo.password), 'hex'))
        : !!user && timingSafeEqual(key, Buffer.from(user.passwordHash, 'hex'));
      if (!valid) return res.status(401).json({ error: 'Email atau kata sandi salah.', code: 'INVALID_CREDENTIALS' });

      const token = randomBytes(32).toString('hex');
      const now = Date.now();
      const expiresAt = now + sessionTtl;
      if (!store.auth.addSession(digest(token), email, now, expiresAt)) {
        return res.status(429).json({ error: 'Sesi akun penuh. Coba lagi nanti.', code: 'SESSION_LIMIT' });
      }
      return res.json({ token, email, fullName: user?.fullName ?? null, expiresAt });
    } finally {
      busy = false;
    }
  });

  router.get('/session', (req, res) => {
    const session = authenticate(req.get('Authorization'));
    return session ? res.json(session) : res.status(401).json(sessionRequired);
  });
  router.delete('/session', (req, res) => {
    const hash = tokenHash(req.get('Authorization'));
    if (hash) store.auth.revokeSession(hash);
    res.json({ status: 'signed_out' });
  });

  router.post('/forgot-password', (req, res) => {
    if (!req.is('application/json')) return res.status(415).json(jsonOnly);
    const input = forgotPassword.safeParse(req.body);
    if (!input.success) {
      return res.status(400).json({ error: 'Format email tidak valid.', code: 'INVALID_FORGOT_PASSWORD' });
    }
    const targetEmail = input.data.email;
    const delay = retryAfter('reset:' + targetEmail, Date.now());
    if (delay) return res.set('Retry-After', String(delay)).status(429).json(limited);

    const neutralMessage = 'Jika email terdaftar, kode pemulihan telah dikirim.';
    const existing = targetEmail === demo.email ? undefined : store.auth.user(targetEmail);
    if (!existing) {
      return res.json({ message: neutralMessage });
    }
    const token = randomBytes(24).toString('hex');
    const now = Date.now();
    store.auth.createResetToken(targetEmail, digest(token), now, now + resetTtl);
    const includeDebug = process.env.NODE_ENV !== 'production' || process.env.DEMO_RESET_TOKEN === 'true' || demo.demoResetToken === true;
    return res.json({
      message: neutralMessage,
      ...(includeDebug ? { debugToken: token } : {}),
    });
  });

  router.post('/reset-password', async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json(jsonOnly);
    const input = resetPassword.safeParse(req.body);
    if (!input.success) {
      return res.status(400).json({
        error: 'Data pemulihan kata sandi tidak valid.', code: 'INVALID_RESET_PASSWORD', fields: input.error.flatten().fieldErrors,
      });
    }
    const { email: targetEmail, token, newPassword } = input.data;
    const delay = retryAfter('reset-confirm:' + targetEmail, Date.now());
    if (delay) return res.set('Retry-After', String(delay)).status(429).json(limited);
    busy = true;
    try {
      const salt = randomBytes(16).toString('hex');
      const hash = (await derive(newPassword, salt)).toString('hex');
      const updated = store.auth.consumeResetTokenAndUpdatePassword(targetEmail, digest(token), salt, hash, Date.now());
      if (!updated) {
        return res.status(400).json({
          error: 'Token pemulihan tidak valid atau sudah kedaluwarsa.', code: 'INVALID_RESET_TOKEN',
        });
      }
      return res.json({ message: 'Kata sandi berhasil diperbarui.' });
    } finally {
      busy = false;
    }
  });
  return { router, authenticate, sessionRequired };
}

export function requirePartnerApiKey(configuredKeys?: string): RequestHandler {
  return (req, res, next) => {
    const raw = configuredKeys !== undefined ? configuredKeys : (process.env.PARTNER_API_KEYS ?? '');
    const allowed = raw.split(',').map(key => key.trim()).filter(Boolean)
      .map(key => createHash('sha256').update(key).digest());
    const provided = req.get('X-API-Key')?.trim();
    if (!provided || allowed.length === 0) {
      return res.set('Cache-Control', 'no-store').status(401).json({
        error: 'API key mitra tidak valid.', code: 'INVALID_API_KEY',
      });
    }
    const providedHash = createHash('sha256').update(provided).digest();
    let matched = false;
    for (const candidate of allowed) {
      if (timingSafeEqual(providedHash, candidate)) matched = true;
    }
    if (!matched) {
      return res.set('Cache-Control', 'no-store').status(401).json({
        error: 'API key mitra tidak valid.', code: 'INVALID_API_KEY',
      });
    }
    next();
  };
}

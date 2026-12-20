import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { createStore } from '../src/store.ts';

const config = {
  email: 'demo@example.test',
  password: 'test-only-pass',
  webOrigin: 'http://localhost:8081',
  partnerApiKeys: 'partner-key-nex, partner-key-senandika',
};
const endpoint = '/api/events/demo-tari/register';
const registration = { fullName: 'Peserta Demo', email: config.email, phone: '081234567890', participants: 2, agree: true };

test('HTTP catalog, authentication and registration', async (t) => {
  const store = createStore(':memory:');
  const server = createApp(store, config).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    store.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port;
  const get = (path: string, options?: RequestInit) => fetch(base + path, options);
  const post = (path: string, data: unknown, token?: string) => get(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(data),
  });

  await t.test('health and readiness respond', async () => {
    assert.deepEqual(await (await get('/health')).json(), { status: 'ok' });
    assert.deepEqual(await (await get('/ready')).json(), { status: 'ready' });
    assert.deepEqual(await (await get('/api/health')).json(), { status: 'ok' });
    assert.deepEqual(await (await get('/api/ready')).json(), { status: 'ready' });
  });

  await t.test('serves the OpenAPI document and same-origin Swagger assets before the API fallback', async () => {
    const redirect = await get('/api/docs', { redirect: 'manual' });
    assert.equal(redirect.status, 308);
    assert.equal(new URL(redirect.headers.get('location') ?? '', base + '/api/docs').pathname, '/api/docs/');
    const ui = await get('/api/docs/');
    assert.equal(ui.status, 200);
    assert.match(await ui.text(), /swagger-ui-bundle\.js/);
    for (const path of ['init.js', 'swagger-ui.css', 'swagger-ui-bundle.js']) {
      const asset = await get('/api/docs/' + path);
      assert.equal(asset.status, 200);
      await asset.body?.cancel();
    }
    const spec = await (await get('/api/openapi.json')).json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/');
    assert.deepEqual(spec.paths['/api/events/{id}/register'].post.security, [{ bearerSession: [] }]);
    assert.deepEqual(spec.components.securitySchemes.ApiKeyAuth, {
      type: 'apiKey', in: 'header', name: 'X-API-Key', description: 'Kunci API mitra dari PARTNER_API_KEYS.',
    });
    assert.deepEqual(spec.paths['/api/partner/destinations'].get.security, [{ ApiKeyAuth: [] }]);
    assert.equal((await get('/api/docs/package.json')).status, 404);
  });
  await t.test('lists and relates events and destinations', async () => {
    const destinations = (await (await get('/api/destinations')).json()).items;
    assert.deepEqual(destinations.map((destination: { id: string }) => destination.id), [
      'ubud', 'kotagede', 'wae-rebo', 'kampung-naga', 'pulau-penyengat', 'desa-penglipuran',
      'situs-gunung-padang', 'tenganan-pegringsingan', 'desa-trunyan', 'kanekes-baduy', 'museum-kaa',
    ]);
    assert.equal(destinations[2].narrative, undefined);
    const ubud = await (await get('/api/destinations/ubud')).json();
    assert.equal(ubud.events[0].id, 'demo-tari');
    assert.equal(ubud.latitude, -8.5069);
    assert.equal(ubud.longitude, 115.2625);
    assert.equal((await (await get('/api/events?destinationId=ubud&upcoming=true')).json()).items.length, 1);
    assert.equal((await get('/api/events?upcoming=invalid')).status, 400);
    assert.equal((await get('/api/events/missing')).status, 404);
    assert.equal((await get('/api/destinations/missing')).status, 404);
  });
  await t.test('protects /api/partner/destinations with X-API-Key without locking public /api/destinations', async () => {
    const publicRes = await get('/api/destinations');
    assert.equal(publicRes.status, 200);
    const publicBody = await publicRes.json();

    const missing = await get('/api/partner/destinations');
    assert.equal(missing.status, 401);
    assert.equal((await missing.json()).code, 'INVALID_API_KEY');

    const wrong = await get('/api/partner/destinations', { headers: { 'X-API-Key': 'wrong-key' } });
    assert.equal(wrong.status, 401);
    assert.equal((await wrong.json()).code, 'INVALID_API_KEY');

    for (const validKey of ['partner-key-nex', 'partner-key-senandika']) {
      const ok = await get('/api/partner/destinations', { headers: { 'X-API-Key': validKey } });
      assert.equal(ok.status, 200);
      assert.deepEqual(await ok.json(), publicBody);
    }
  });
  await t.test('publishes heritage covers and geographic fields with documented detail sources', async () => {
    const { items } = await (await get('/api/destinations')).json();
    for (const { id, coverImageUrl, coverSourceUrl, coverCredit, latitude, longitude } of items.slice(2)) {
      assert.match(coverImageUrl, /^https:\/\/upload\.wikimedia\.org\//);
      assert.match(coverSourceUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.match(coverCredit, /CC BY|Domain publik/);
      assert.equal(Number.isFinite(latitude) && Number.isFinite(longitude), true, id);
      const detail = await (await get('/api/destinations/' + id)).json();
      assert.match(detail.narrative.sourceUrl, /^https:\/\//);
      assert.ok(detail.etiquette.length);
      assert.deepEqual(detail.events, []);
    }
  });
  await t.test('serves a sourced narrative and coordinates without inventing associated events', async () => {
    const response = await get('/api/destinations/wae-rebo');
    assert.equal(response.status, 200);
    const destination = await response.json();
    assert.equal(destination.isSample, true);
    assert.equal(destination.latitude, -8.77);
    assert.equal(destination.longitude, 120.28416667);
    assert.match(destination.narrative.sourceUrl, /^https:\/\/articles\.unesco\.org\//);
    assert.deepEqual(destination.events, []);
    const kotagede = await (await get('/api/destinations/kotagede')).json();
    assert.match(kotagede.narrative.sourceUrl, /^https:\/\/kebudayaan\.jogjakota\.go\.id\//);
    assert.equal(kotagede.events[0].id, 'demo-perak');
    const events = (await (await get('/api/events')).json()).items;
    for (const event of events) {
      assert.equal(event.destination.id, event.destinationId);
      assert.equal(event.isSample, true);
    }
  });
  await t.test('accepts CORS preflight for configured preview', async () => {
    const response = await get(endpoint, { method: 'OPTIONS', headers: { Origin: config.webOrigin } });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), config.webOrigin);
  });
  await t.test('returns consistent JSON for protocol and routing errors', async () => {
    const headers = { 'Content-Type': 'application/json' };
    const login = '/api/auth/login';
    for (const [response, status, code] of [
      [await get('/missing'), 404, 'ROUTE_NOT_FOUND'],
      [await get(login, { method: 'POST', body: 'plain text' }), 415, 'UNSUPPORTED_MEDIA_TYPE'],
      [await get(login, { method: 'POST', headers, body: '{' }), 400, 'INVALID_JSON'],
      [await post(login, { password: 'x'.repeat(17000) }), 413, 'PAYLOAD_TOO_LARGE'],
    ] as const) {
      assert.equal(response.status, status);
      const error = await response.json();
      assert.equal(error.code, code);
      assert.equal(typeof error.error, 'string');
    }
  });
  await t.test('validates login and requires a token to register', async () => {
    assert.equal((await post('/api/auth/login', { email: 'invalid' })).status, 400);
    assert.equal((await post('/api/auth/login', { email: config.email, password: 'wrong-pass' })).status, 401);
    assert.equal((await post(endpoint, registration)).status, 401);
  });
  await t.test('rejects invalid input, stores one concurrent submission, and hides contact data', async () => {
    const login = await post('/api/auth/login', { email: config.email, password: config.password });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    const secondLogin = await post('/api/auth/login', { email: config.email, password: config.password });
    const { token: secondToken } = await secondLogin.json();
    assert.notEqual(secondToken, token);
    const invalid = await post(endpoint, { ...registration, agree: false }, token);
    assert.equal(invalid.status, 400);
    const validation = await invalid.json();
    assert.equal(validation.code, 'INVALID_REGISTRATION');
    assert.ok(validation.fields.agree.length > 0);
    const results = await Promise.all([post(endpoint, registration, token), post(endpoint, registration, secondToken)]);
    assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
    const accepted = results.find(result => result.status === 201);
    assert(accepted);
    const receipt = await accepted.json();
    assert.equal(receipt.participants, 2);
    assert.equal(receipt.status, 'CONFIRMED');
    const event = await (await get('/api/events/demo-tari')).json();
    assert.equal(event.registeredCount, 2);
    assert.equal(event.spotsLeft, 10);
    assert.equal(JSON.stringify(event).includes(registration.phone), false);
    assert.equal(JSON.stringify(event).includes(registration.email), false);
  });
});

test('signup, identity and sessions persist without storing credentials or tokens in plaintext', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'nusajejak-auth-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'culture.sqlite');
  const input = { fullName: ' Peserta QA ', email: 'QA@Example.test', password: 'synthetic-only-password' };
  const email = input.email.toLowerCase();
  const previous = new DatabaseSync(path);
  previous.exec(`
    CREATE TABLE registrations (
      id TEXT PRIMARY KEY, event_id TEXT NOT NULL, account TEXT NOT NULL,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      participants INTEGER NOT NULL CHECK (participants BETWEEN 1 AND 10),
      note TEXT, created_at TEXT NOT NULL, UNIQUE (event_id, account)
    );
  `);
  previous.prepare('INSERT INTO registrations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run('prior-receipt', 'demo-perak', config.email, registration.fullName, config.email,
      registration.phone, 2, null, new Date().toISOString());
  previous.close();
  let store = createStore(path);
  assert.equal(store.count('demo-perak'), 2);
  let server = createApp(store, config).listen(0, '127.0.0.1');
  await once(server, 'listening');
  let base = '';
  function useAddress() {
    const address = server.address();
    assert(address && typeof address === 'object');
    base = 'http://127.0.0.1:' + address.port;
  }
  useAddress();
  async function close() {
    try { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
    finally { store.close(); }
  }
  const request = (route: string, method: string, data?: unknown, token?: string) => fetch(base + route, {
    method, headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const signUp = '/api/auth/register';
  const login = '/api/auth/login';
  const session = '/api/auth/session';
  let bearer: string;
  try {
    assert.equal((await request(signUp, 'POST', { ...input, password: 'too-short' })).status, 400);
    assert.equal((await request(signUp, 'POST', { ...input, email: config.email })).status, 409);
    const created = await request(signUp, 'POST', input);
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), { email, fullName: 'Peserta QA' });
    assert.equal((await request(signUp, 'POST', { ...input, email })).status, 409);
    assert.equal((await request(login, 'POST', {})).status, 400);
    assert.equal((await request(login, 'POST', { email, password: 'incorrect-password' })).status, 401);

    const loggedIn = await request(login, 'POST', { email, password: input.password });
    assert.equal(loggedIn.status, 200);
    const result = await loggedIn.json();
    assert.deepEqual(Object.keys(result).sort(), ['email', 'expiresAt', 'fullName', 'token']);
    bearer = result.token;
    assert.match(bearer, /^[a-f0-9]{64}$/);
    const persisted = new DatabaseSync(path, { readOnly: true });
    try {
      const row = persisted.prepare('SELECT password_hash, salt FROM accounts WHERE email = ?').get(email);
      assert.match(String(row?.password_hash), /^[a-f0-9]{64}$/);
      assert.match(String(row?.salt), /^[a-f0-9]{32}$/);
      assert.notEqual(row?.password_hash, input.password);
      const tokenRow = persisted.prepare('SELECT token_hash FROM auth_sessions WHERE email = ?').get(email);
      assert.equal(tokenRow?.token_hash, createHash('sha256').update(bearer).digest('hex'));
    } finally { persisted.close(); }
  } finally { await close(); }

  store = createStore(path);
  server = createApp(store, config).listen(0, '127.0.0.1');
  await once(server, 'listening');
  useAddress();
  try {
    const restored = await request(session, 'GET', undefined, bearer);
    assert.equal(restored.status, 200);
    const profile = await restored.json();
    assert.ok(Number.isFinite(profile.expiresAt) && profile.expiresAt > Date.now());
    assert.deepEqual(profile, { email, fullName: 'Peserta QA', expiresAt: profile.expiresAt });
    assert.equal((await request(endpoint, 'POST', registration, bearer)).status, 201);
    const demo = await (await request(login, 'POST', configCredentials())).json();
    assert.equal((await request('/api/events/demo-perak/register', 'POST', registration, demo.token)).status, 409);
    assert.equal((await request(endpoint, 'POST', registration, demo.token)).status, 201);
    assert.equal((await request(endpoint, 'POST', { ...registration, email }, bearer)).status, 409);
    assert.equal((await request(session, 'DELETE', undefined, bearer)).status, 200);
    assert.equal((await request(session, 'GET', undefined, bearer)).status, 401);
    assert.equal((await request(endpoint, 'POST', registration, bearer)).status, 401);
    const db = new DatabaseSync(path);
    db.prepare('UPDATE auth_sessions SET expires_at = ?').run(Date.now() - 1);
    db.close();
    assert.equal((await request(session, 'GET', undefined, demo.token)).status, 401);
    assert.equal((await request(endpoint, 'POST', registration, '0'.repeat(64))).status, 401);
  } finally { await close(); }

  function configCredentials() {
    return { email: config.email, password: config.password };
  }
});

test('password reset issues hashed single-use tokens, revokes old sessions, and updates credentials', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'nusajejak-reset-'));
  t.after(() => {
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); }
    catch { /* Windows WAL handle cleanup */ }
  });
  const path = join(dir, 'culture.sqlite');
  const store = createStore(path);
  const server = createApp(store, { ...config, demoResetToken: true }).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    store.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port;
  const req = (route: string, method: string, data?: unknown, token?: string) => fetch(base + route, {
    method,
    headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });

  const email = 'reset.user@example.test';
  const oldPassword = 'initial-strong-password';
  const newPassword = 'updated-strong-password';
  assert.equal((await req('/api/auth/register', 'POST', { email, fullName: 'Reset User', password: oldPassword })).status, 201);
  const oldLogin = await req('/api/auth/login', 'POST', { email, password: oldPassword });
  assert.equal(oldLogin.status, 200);
  const { token: oldSessionToken } = await oldLogin.json();

  // Unknown email still returns neutral 200 without debugToken
  const unknownRes = await req('/api/auth/forgot-password', 'POST', { email: 'nobody@example.test' });
  assert.equal(unknownRes.status, 200);
  const unknownBody = await unknownRes.json();
  assert.equal(unknownBody.message, 'Jika email terdaftar, kode pemulihan telah dikirim.');
  assert.equal(unknownBody.debugToken, undefined);

  // Registered email receives debugToken and stores SHA-256 hash in SQLite
  const forgotRes = await req('/api/auth/forgot-password', 'POST', { email });
  assert.equal(forgotRes.status, 200);
  const forgotBody = await forgotRes.json();
  assert.equal(forgotBody.message, 'Jika email terdaftar, kode pemulihan telah dikirim.');
  assert.match(forgotBody.debugToken, /^[a-f0-9]{48}$/);

  const dbCheck = new DatabaseSync(path, { readOnly: true });
  let storedRow;
  try {
    storedRow = dbCheck.prepare('SELECT token_hash, used FROM password_reset_tokens WHERE email = ?').get(email);
  } finally {
    dbCheck.close();
  }
  assert.equal(storedRow?.token_hash, createHash('sha256').update(forgotBody.debugToken).digest('hex'));
  assert.equal(storedRow?.used, 0);

  // Short password (< 8) and wrong token are rejected with 400
  assert.equal((await req('/api/auth/reset-password', 'POST', { email, token: forgotBody.debugToken, newPassword: 'short' })).status, 400);
  assert.equal((await req('/api/auth/reset-password', 'POST', { email, token: 'wrong-token', newPassword })).status, 400);

  // Expired token is rejected with 400
  const dbExpire = new DatabaseSync(path);
  try {
    dbExpire.prepare('UPDATE password_reset_tokens SET expires_at = ? WHERE email = ?').run(Date.now() - 1000, email);
  } finally {
    dbExpire.close();
  }
  assert.equal((await req('/api/auth/reset-password', 'POST', { email, token: forgotBody.debugToken, newPassword })).status, 400);

  // Request a fresh token and reset password successfully
  const freshForgot = await (await req('/api/auth/forgot-password', 'POST', { email })).json();
  const resetRes = await req('/api/auth/reset-password', 'POST', {
    email, token: freshForgot.debugToken, newPassword,
  });
  assert.equal(resetRes.status, 200);
  assert.equal((await resetRes.json()).message, 'Kata sandi berhasil diperbarui.');

  // Prior session is invalidated, old password fails, new password succeeds, and token cannot be reused
  assert.equal((await req('/api/auth/session', 'GET', undefined, oldSessionToken)).status, 401);
  assert.equal((await req('/api/auth/login', 'POST', { email, password: oldPassword })).status, 401);
  assert.equal((await req('/api/auth/login', 'POST', { email, password: newPassword })).status, 200);
  assert.equal((await req('/api/auth/reset-password', 'POST', {
    email, token: freshForgot.debugToken, newPassword: 'another-password-123',
  })).status, 400);
});

test('migrates legacy accounts, supports participant trust profiles, two-way ratings, and NusaJejak+ subscription', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'nusajejak-social-'));
  t.after(() => {
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); }
    catch { /* Windows WAL handle cleanup */ }
  });
  const path = join(dir, 'culture.sqlite');

  // Seed legacy 4-column accounts table before store initialization
  const legacy = new DatabaseSync(path);
  legacy.exec('CREATE TABLE accounts (email TEXT PRIMARY KEY, full_name TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL);');
  legacy.prepare('INSERT INTO accounts VALUES (?, ?, ?, ?)').run('legacy@example.test', 'Legacy User', '00'.repeat(16), '11'.repeat(32));
  legacy.close();

  const store = createStore(path);
  const server = createApp(store, config).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    store.close();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port;
  const req = (route: string, method: string, data?: unknown, token?: string) => fetch(base + route, {
    method,
    headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });

  // Verify legacy row preserved with safe defaults
  const legacyProfile = await (await req('/api/users/' + encodeURIComponent('legacy@example.test'), 'GET')).json();
  assert.equal(legacyProfile.fullName, 'Legacy User');
  assert.equal(legacyProfile.subscriptionTier, 'FREE');
  assert.equal(legacyProfile.badge.code, 'BRONZE');

  // Register two participants and an outsider
  const userA = { email: 'alice@example.test', fullName: 'Alice Nusantara', password: 'strong-password-alice' };
  const userB = { email: 'budi@example.test', fullName: 'Budi Pratama', password: 'strong-password-budi' };
  const userC = { email: 'citra@example.test', fullName: 'Citra Outsider', password: 'strong-password-citra' };
  for (const u of [userA, userB, userC]) {
    assert.equal((await req('/api/auth/register', 'POST', u)).status, 201);
  }
  const tokenA = (await (await req('/api/auth/login', 'POST', { email: userA.email, password: userA.password })).json()).token;
  const tokenB = (await (await req('/api/auth/login', 'POST', { email: userB.email, password: userB.password })).json()).token;
  const tokenC = (await (await req('/api/auth/login', 'POST', { email: userC.email, password: userC.password })).json()).token;

  // Profile update & NusaJejak+ subscription (does not alter reputation badge tier)
  const updatedA = await req('/api/profile', 'PATCH', { bio: 'Suka tari tradisional dan kriya.' }, tokenA);
  assert.equal(updatedA.status, 200);
  assert.equal((await updatedA.json()).bio, 'Suka tari tradisional dan kriya.');

  const plusRes = await req('/api/subscriptions/plus', 'POST', undefined, tokenA);
  assert.equal(plusRes.status, 201);
  const plusData = await plusRes.json();
  assert.equal(plusData.order.planCode, 'NUSAJEJAK_PLUS');
  assert.equal(plusData.order.amountIdr, 29000);
  assert.equal(plusData.profile.subscriptionTier, 'PLUS');
  assert.equal(plusData.profile.badge.code, 'BRONZE');

  // Register Alice & Budi in demo-tari
  assert.equal((await req('/api/events/demo-tari/register', 'POST', {
    fullName: userA.fullName, email: userA.email, phone: '081234567890', participants: 1, agree: true,
  }, tokenA)).status, 201);
  assert.equal((await req('/api/events/demo-tari/register', 'POST', {
    fullName: userB.fullName, email: userB.email, phone: '081298765432', participants: 1, agree: true,
  }, tokenB)).status, 201);

  // Public participant list never leaks phone/email and shows badge/plus status
  const listRes = await req('/api/events/demo-tari/participants', 'GET', undefined, tokenA);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(JSON.stringify(listBody).includes('081234567890'), false);
  assert.equal(JSON.stringify(listBody).includes('alice@example.test'), false);
  assert.equal(listBody.viewerIsParticipant, true);
  assert.equal(listBody.items.length, 2);
  const aliceItem = listBody.items.find((item: { fullName: string }) => item.fullName === userA.fullName);
  const budiItem = listBody.items.find((item: { fullName: string }) => item.fullName === userB.fullName);
  assert.equal(aliceItem.subscriptionTier, 'PLUS');
  assert.equal(aliceItem.isSelf, true);
  assert.equal(budiItem.canRate, true);

  // Self-rating, outsider rating, and valid two-way rating + duplicate rejection
  assert.equal((await req('/api/events/demo-tari/ratings', 'POST', { targetUserId: aliceItem.userId, score: 5 }, tokenA)).status, 400);
  assert.equal((await req('/api/events/demo-tari/ratings', 'POST', { targetUserId: budiItem.userId, score: 5 }, tokenC)).status, 403);

  const rateAB = await req('/api/events/demo-tari/ratings', 'POST', {
    targetUserId: budiItem.userId, score: 5, comment: 'Sangat menghormati aturan pura.',
  }, tokenA);
  assert.equal(rateAB.status, 201);
  const rateABBody = await rateAB.json();
  assert.equal(rateABBody.targetSummary.avgRating, 5);
  assert.equal(rateABBody.targetSummary.ratingCount, 1);

  // Duplicate rating blocked with 409
  assert.equal((await req('/api/events/demo-tari/ratings', 'POST', { targetUserId: budiItem.userId, score: 4 }, tokenA)).status, 409);

  // Two-way: Budi rates Alice back
  const rateBA = await req('/api/events/demo-tari/ratings', 'POST', {
    targetUserId: aliceItem.userId, score: 4, comment: 'Teman diskusi budaya yang baik.',
  }, tokenB);
  assert.equal(rateBA.status, 201);
  assert.equal((await rateBA.json()).targetSummary.avgRating, 4);

  // Public user trust profile reflects rating and review
  const budiPublic = await (await req('/api/users/' + budiItem.userId, 'GET')).json();
  assert.equal(budiPublic.avgRating, 5);
  assert.equal(budiPublic.ratingCount, 1);
  assert.equal(budiPublic.recentRatings[0].comment, 'Sangat menghormati aturan pura.');

  // Cancel Plus resets tier back to FREE
  const cancelRes = await req('/api/subscriptions/plus', 'DELETE', undefined, tokenA);
  assert.equal(cancelRes.status, 200);
  assert.equal((await cancelRes.json()).subscriptionTier, 'FREE');
});

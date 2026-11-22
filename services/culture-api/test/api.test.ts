import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { createStore } from '../src/store.ts';

const config = { email: 'demo@example.test', password: 'test-only-pass', webOrigin: 'http://localhost:8081' };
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
  });
  await t.test('lists and relates events and destinations', async () => {
    assert.equal((await (await get('/api/destinations')).json()).items.length, 2);
    assert.equal((await (await get('/api/destinations/ubud')).json()).events[0].id, 'demo-tari');
    assert.equal((await (await get('/api/events?destinationId=ubud&upcoming=true')).json()).items.length, 1);
    assert.equal((await get('/api/events?upcoming=invalid')).status, 400);
    assert.equal((await get('/api/events/missing')).status, 404);
    assert.equal((await get('/api/destinations/missing')).status, 404);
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
    const invalid = await post(endpoint, { ...registration, agree: false }, token);
    assert.equal(invalid.status, 400);
    const validation = await invalid.json();
    assert.equal(validation.code, 'INVALID_REGISTRATION');
    assert.ok(validation.fields.agree.length > 0);
    const results = await Promise.all([post(endpoint, registration, token), post(endpoint, registration, token)]);
    assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
    const accepted = results.find(result => result.status === 201);
    assert(accepted);
    assert.equal((await accepted.json()).participants, 2);
    const event = await (await get('/api/events/demo-tari')).json();
    assert.equal(event.registeredCount, 2);
    assert.equal(event.spotsLeft, 10);
    assert.equal(JSON.stringify(event).includes(registration.phone), false);
    assert.equal(JSON.stringify(event).includes(registration.email), false);
  });
});

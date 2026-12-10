import { createApp } from './app.ts';
import { createStore } from './store.ts';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const email = process.env.DEMO_EMAIL?.trim().toLowerCase();
const password = process.env.DEMO_PASSWORD;
if (Boolean(email) !== Boolean(password) || (password && (password.length < 8 || password.length > 128))) {
  throw new Error('Set both demo credentials and use an 8–128 character password.');
}
const databasePath = process.env.DATABASE_PATH || './data/culture.sqlite';
if (process.env.NODE_ENV === 'production' && (databasePath === ':memory:' || databasePath.startsWith('file:'))) {
  throw new Error('Production DATABASE_PATH must be a filesystem path.');
}
const store = createStore(databasePath);
const server = createApp(store, {
  email,
  password,
  webOrigin: process.env.WEB_ORIGIN || 'http://localhost:8081',
  partnerApiKeys: process.env.PARTNER_API_KEYS,
  demoResetToken: process.env.DEMO_RESET_TOKEN === 'true',
})
  .listen(port, host, () => console.log(`Culture API listening on ${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => store.close()));
}

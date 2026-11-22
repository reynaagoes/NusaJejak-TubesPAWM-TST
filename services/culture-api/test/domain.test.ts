import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { events } from '../src/catalog.ts';
import { availability, registrationSchema } from '../src/domain.ts';
import { createStore } from '../src/store.ts';

const event = events[0];
const input = { fullName: 'Peserta Demo', email: 'peserta@example.test', phone: '081234567890', participants: 2, agree: true as const };

test('availability accounts for capacity, status, and event start', () => {
  const before = Date.parse(event.startAt) - 1;
  assert.deepEqual(availability(event, 2, before), { registeredCount: 2, spotsLeft: 10, registrationOpen: true });
  assert.equal(availability(event, 12, before).registrationOpen, false);
  assert.equal(availability(event, 0, before + 1).registrationOpen, false);
  assert.equal(availability({ ...event, status: 'CANCELLED' }, 0, before).registrationOpen, false);
  assert.equal(availability({ ...event, capacity: null }, 0, before).spotsLeft, null);
});

test('registration validates phone, participant limits, and consent', () => {
  assert.equal(registrationSchema.safeParse(input).success, true);
  for (const patch of [{ phone: '123' }, { participants: 11 }, { participants: true }, { participants: [1] }, { agree: false }]) {
    assert.equal(registrationSchema.safeParse({ ...input, ...patch }).success, false);
  }
});

test('store enforces duplicate and capacity rules and rolls back rejected registrations', () => {
  const store = createStore(':memory:');
  try {
    const smallEvent = { ...event, capacity: 3 };
    assert.equal(store.register(smallEvent, 'a', input).status, 'CONFIRMED');
    assert.match(store.register(smallEvent, 'a', input).error ?? '', /sudah/);
    assert.match(store.register(smallEvent, 'b', input).error ?? '', /kuota/);
    assert.equal(store.register(smallEvent, 'b', { ...input, participants: 1 }).status, 'CONFIRMED');
    assert.equal(store.count(event.id), 3);
  } finally {
    store.close();
  }
});

test('file-backed stores share capacity and retain registrations after reopening', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'culture-api-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'culture.sqlite');
  const first = createStore(path);
  const second = createStore(path);
  try {
    const smallEvent = { ...event, capacity: 3 };
    assert.equal(first.register(smallEvent, 'a', input).status, 'CONFIRMED');
    assert.match(second.register(smallEvent, 'b', input).error ?? '', /kuota/);
    assert.equal(second.register(smallEvent, 'b', { ...input, participants: 1 }).status, 'CONFIRMED');
  } finally {
    second.close();
    first.close();
  }
  const reopened = createStore(path);
  try {
    assert.equal(reopened.count(event.id), 3);
    assert.match(reopened.register(event, 'a', input).error ?? '', /sudah/);
  } finally {
    reopened.close();
  }
});

test('production startup rejects a memory database', () => {
  const result = spawnSync(process.execPath, ['src/server.ts'], {
    env: { ...process.env, NODE_ENV: 'production', DATABASE_PATH: ':memory:', DEMO_EMAIL: '', DEMO_PASSWORD: '' },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Production DATABASE_PATH must be a filesystem path/);
});

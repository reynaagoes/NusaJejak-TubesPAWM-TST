import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { createCatalog, destinations, events } from '../src/catalog.ts';
import { availability, computeBadgeTier, registrationSchema } from '../src/domain.ts';
import { createStore } from '../src/store.ts';

const event = events[0];
const input = { fullName: 'Peserta Demo', email: 'peserta@example.test', phone: '081234567890', participants: 2, agree: true as const };

test('rejects invalid catalog identities, relationships, dates, capacity and coordinates', () => {
  assert.throws(() => createCatalog([...destinations, { ...destinations[0], id: 'unique-id' }], events), /destination key/);
  assert.throws(() => createCatalog(destinations, [...events, event]), /event ID/);
  assert.throws(() => createCatalog(destinations, [{ ...event, destinationId: 'missing' }]), /Unknown destination/);
  assert.throws(() => createCatalog(destinations, [{ ...event, endAt: event.startAt }]), /event dates/);
  assert.throws(() => createCatalog(destinations, [{ ...event, capacity: 1.5 }]), /event capacity/);
  assert.throws(() => createCatalog([{ ...destinations[0], latitude: -8, longitude: undefined }], []), /Invalid coordinates/);
  assert.throws(() => createCatalog([{ ...destinations[0], latitude: -95 }], []), /Invalid coordinates/);
});

test('shows published ongoing events until their end, with registration closed at their start', () => {
  const end = Date.parse(event.endAt);
  const catalog = createCatalog(destinations, [event,
    { ...events[1], status: 'CANCELLED' }, { ...event, id: 'draft', status: 'DRAFT' }]);
  assert.deepEqual(catalog.listEvents(undefined, true, end), [event]);
  assert.deepEqual(catalog.listEvents(undefined, true, end + 1), []);
  assert.deepEqual(catalog.listEvents('kotagede', false), []);
  assert.equal(availability(event, 0, Date.parse(event.startAt)).registrationOpen, false);
});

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
    assert.match(store.register({ ...smallEvent, status: 'CANCELLED' }, 'a', input).error ?? '', /dibatalkan/);
    assert.match(store.register({ ...smallEvent, startAt: '2000-01-01T00:00:00Z' }, 'c', input).error ?? '', /dimulai/);
    assert.match(store.register(smallEvent, 'c', input).error ?? '', /penuh/);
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
    timeout: 15000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Production DATABASE_PATH must be a filesystem path/);
});

test('computes reputation-based badge tiers accurately across all four levels', () => {
  const bronze = computeBadgeTier({ completedEventsCount: 1, provincesVisitedCount: 1, avgRating: 5.0 });
  assert.equal(bronze.level, 1);
  assert.equal(bronze.code, 'BRONZE');
  assert.equal(bronze.name, 'Perintis');

  const silver = computeBadgeTier({ completedEventsCount: 2, provincesVisitedCount: 1, avgRating: 4.0 });
  assert.equal(silver.level, 2);
  assert.equal(silver.code, 'SILVER');
  assert.equal(silver.name, 'Penjelajah');
  assert.equal(silver.nextTierName, 'Pelestari');

  const gold = computeBadgeTier({ completedEventsCount: 5, provincesVisitedCount: 1, avgRating: 4.5 });
  assert.equal(gold.level, 3);
  assert.equal(gold.code, 'GOLD');
  assert.equal(gold.name, 'Pelestari');

  const platinum = computeBadgeTier({ completedEventsCount: 10, provincesVisitedCount: 2, avgRating: 4.8 });
  assert.equal(platinum.level, 4);
  assert.equal(platinum.code, 'PLATINUM');
  assert.equal(platinum.name, 'Duta Budaya');
  assert.equal(platinum.nextTierName, null);
});

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  for (const patch of [{ phone: '123' }, { participants: 11 }, { agree: false }]) {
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

test('file-backed SQLite preserves registrations and duplicate protection after reopening', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nusajejak-'));
  const path = join(directory, 'culture.sqlite');
  try {
    const store = createStore(path);
    try {
      assert.equal(store.register(event, 'a', input).status, 'CONFIRMED');
    } finally {
      store.close();
    }
    const reopened = createStore(path);
    try {
      assert.equal(reopened.count(event.id), 2);
      assert.match(reopened.register(event, 'a', input).error ?? '', /sudah/);
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

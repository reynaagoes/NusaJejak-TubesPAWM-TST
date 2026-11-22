import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { CulturalEvent } from './catalog.ts';
import { availability, type Registration } from './domain.ts';

export function createStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 3000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY, event_id TEXT NOT NULL, account TEXT NOT NULL,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
      participants INTEGER NOT NULL CHECK (participants BETWEEN 1 AND 10),
      note TEXT, created_at TEXT NOT NULL, UNIQUE (event_id, account)
    );
  `);
  const totals = db.prepare('SELECT COALESCE(SUM(participants), 0) AS total FROM registrations WHERE event_id = ?');
  const exists = db.prepare('SELECT 1 FROM registrations WHERE event_id = ? AND account = ?');
  const insert = db.prepare('INSERT INTO registrations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const count = (eventId: string) => Number(totals.get(eventId)?.total ?? 0);
  return {
    count,
    check: () => db.prepare('SELECT 1 FROM registrations LIMIT 1').all(),
    close: () => db.close(),
    register(event: CulturalEvent, account: string, input: Registration) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const { registrationOpen, spotsLeft } = availability(event, count(event.id));
        if (exists.get(event.id, account)) return { error: 'Anda sudah terdaftar.' };
        if (!registrationOpen) return { error: 'Pendaftaran ditutup atau kuota penuh.' };
        if (spotsLeft !== null && input.participants > spotsLeft) return { error: 'Jumlah peserta melebihi sisa kuota.' };
        const id = randomUUID();
        const createdAt = new Date().toISOString();
        insert.run(id, event.id, account, input.fullName, input.email, input.phone, input.participants, input.note || null, createdAt);
        db.exec('COMMIT');
        return { id, eventId: event.id, participants: input.participants, createdAt, status: 'CONFIRMED' };
      } finally {
        if (db.isTransaction) db.exec('ROLLBACK');
      }
    },
  };
}

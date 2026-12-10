import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { CulturalEvent } from './catalog.ts';
import { availability, registrationClosure, type Registration } from './domain.ts';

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
    CREATE TABLE IF NOT EXISTS accounts (
      email TEXT PRIMARY KEY, full_name TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS auth_sessions_email ON auth_sessions(email);
    CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS password_reset_email ON password_reset_tokens(email);
    CREATE INDEX IF NOT EXISTS password_reset_expiry ON password_reset_tokens(expires_at);
  `);
  const totals = db.prepare('SELECT COALESCE(SUM(participants), 0) AS total FROM registrations WHERE event_id = ?');
  const exists = db.prepare('SELECT 1 FROM registrations WHERE event_id = ? AND account = ?');
  const insert = db.prepare('INSERT INTO registrations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const count = (eventId: string) => Number(totals.get(eventId)?.total ?? 0);
  const addUser = db.prepare('INSERT INTO accounts VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING');
  const user = db.prepare('SELECT full_name AS fullName, salt, password_hash AS passwordHash FROM accounts WHERE email = ?');
  const addSession = db.prepare(`INSERT INTO auth_sessions (token_hash, email, expires_at)
    SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM auth_sessions WHERE email = ?) < 100`);
  const prune = db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?');
  const session = db.prepare(`SELECT s.email, s.expires_at AS expiresAt, a.full_name AS fullName
    FROM auth_sessions s LEFT JOIN accounts a ON a.email = s.email WHERE s.token_hash = ? AND s.expires_at > ?`);
  const revoke = db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?');
  const pruneResets = db.prepare('DELETE FROM password_reset_tokens WHERE expires_at <= ?');
  const clearUserResets = db.prepare('DELETE FROM password_reset_tokens WHERE email = ?');
  const addResetToken = db.prepare('INSERT INTO password_reset_tokens (token_hash, email, expires_at, used) VALUES (?, ?, ?, 0)');
  const findValidReset = db.prepare('SELECT token_hash FROM password_reset_tokens WHERE token_hash = ? AND email = ? AND used = 0 AND expires_at > ?');
  const markResetUsed = db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE token_hash = ?');
  const updatePassword = db.prepare('UPDATE accounts SET salt = ?, password_hash = ? WHERE email = ?');
  const revokeAllUserSessions = db.prepare('DELETE FROM auth_sessions WHERE email = ?');
  return {
    auth: {
      addUser: (email: string, name: string, salt: string, hash: string) => addUser.run(email, name, salt, hash).changes === 1,
      user: (email: string) => user.get(email) as { fullName: string; salt: string; passwordHash: string } | undefined,
      addSession(hash: string, email: string, now: number, expiresAt: number) {
        prune.run(now);
        return addSession.run(hash, email, expiresAt, email).changes === 1;
      },
      session: (hash: string, now: number) =>
        session.get(hash, now) as { email: string; expiresAt: number; fullName: string | null } | undefined,
      revokeSession: (hash: string) => { revoke.run(hash); },
      createResetToken(email: string, tokenHash: string, now: number, expiresAt: number) {
        pruneResets.run(now);
        clearUserResets.run(email);
        addResetToken.run(tokenHash, email, expiresAt);
      },
      consumeResetTokenAndUpdatePassword(email: string, tokenHash: string, salt: string, passwordHash: string, now: number) {
        db.exec('BEGIN IMMEDIATE');
        try {
          const valid = findValidReset.get(tokenHash, email, now);
          if (!valid) return false;
          markResetUsed.run(tokenHash);
          const updated = updatePassword.run(salt, passwordHash, email);
          if (updated.changes !== 1) return false;
          revokeAllUserSessions.run(email);
          db.exec('COMMIT');
          return true;
        } finally {
          if (db.isTransaction) db.exec('ROLLBACK');
        }
      },
    },
    count,
    check: () => db.prepare('SELECT 1 FROM registrations LIMIT 1').all(),
    close: () => db.close(),
    register(event: CulturalEvent, account: string, input: Registration) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const now = Date.now();
        const closure = registrationClosure(event, now);
        if (closure) return { error: closure };
        if (exists.get(event.id, account)) return { error: 'Anda sudah terdaftar.' };
        const { spotsLeft } = availability(event, count(event.id), now);
        if (spotsLeft === 0) return { error: 'Kuota kegiatan sudah penuh.' };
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

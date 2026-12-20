import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { catalog, type CulturalEvent } from './catalog.ts';
import { availability, computeBadgeTier, registrationClosure, type Registration } from './domain.ts';

export type SubscriptionTier = 'FREE' | 'PLUS';

export function publicUserId(email: string) {
  return 'u_' + createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 12);
}

const accountMigrations: readonly [string, string][] = [
  ['subscription_tier', "TEXT NOT NULL DEFAULT 'FREE'"],
  ['subscription_started_at', 'TEXT'],
  ['bio', "TEXT NOT NULL DEFAULT ''"],
  ['avg_rating', 'REAL NOT NULL DEFAULT 0'],
  ['rating_count', 'INTEGER NOT NULL DEFAULT 0'],
];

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
    CREATE TABLE IF NOT EXISTS user_ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      rater_user_id TEXT NOT NULL REFERENCES accounts(email),
      target_user_id TEXT NOT NULL REFERENCES accounts(email),
      score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (event_id, rater_user_id, target_user_id)
    );
    CREATE TABLE IF NOT EXISTS subscription_orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES accounts(email),
      plan_code TEXT NOT NULL,
      amount_idr INTEGER NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS auth_sessions_email ON auth_sessions(email);
    CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS password_reset_email ON password_reset_tokens(email);
    CREATE INDEX IF NOT EXISTS password_reset_expiry ON password_reset_tokens(expires_at);
    CREATE INDEX IF NOT EXISTS user_ratings_target ON user_ratings(target_user_id, created_at);
    CREATE INDEX IF NOT EXISTS user_ratings_event ON user_ratings(event_id);
    CREATE INDEX IF NOT EXISTS subscription_orders_user ON subscription_orders(user_id, created_at);
  `);

  const existingColumns = new Set(
    (db.prepare('PRAGMA table_info(accounts)').all() as { name: string }[]).map(col => col.name),
  );
  for (const [column, definition] of accountMigrations) {
    if (!existingColumns.has(column)) {
      db.exec(`ALTER TABLE accounts ADD COLUMN ${column} ${definition}`);
    }
  }

  const totals = db.prepare('SELECT COALESCE(SUM(participants), 0) AS total FROM registrations WHERE event_id = ?');
  const exists = db.prepare('SELECT 1 FROM registrations WHERE event_id = ? AND account = ?');
  const insert = db.prepare('INSERT INTO registrations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const count = (eventId: string) => Number(totals.get(eventId)?.total ?? 0);
  const addUser = db.prepare('INSERT INTO accounts (email, full_name, salt, password_hash) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING');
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

  const allAccountEmails = db.prepare('SELECT email FROM accounts');
  const profileRow = db.prepare(`SELECT email, full_name AS fullName, bio, subscription_tier AS subscriptionTier,
    subscription_started_at AS subscriptionStartedAt, avg_rating AS avgRating, rating_count AS ratingCount
    FROM accounts WHERE email = ?`);
  const ensureAccountRow = db.prepare('INSERT INTO accounts (email, full_name, salt, password_hash) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING');
  const updateProfileStmt = db.prepare('UPDATE accounts SET full_name = ?, bio = ? WHERE email = ?');
  const userRegistrations = db.prepare('SELECT id, event_id AS eventId, participants, created_at AS createdAt FROM registrations WHERE account = ? ORDER BY created_at DESC');
  const eventRegistrations = db.prepare(`SELECT r.account, r.name AS registrationName, r.participants, r.created_at AS registeredAt,
    a.full_name AS accountName, COALESCE(a.bio, '') AS bio,
    COALESCE(a.subscription_tier, 'FREE') AS subscriptionTier,
    COALESCE(a.avg_rating, 0) AS avgRating,
    COALESCE(a.rating_count, 0) AS ratingCount
    FROM registrations r LEFT JOIN accounts a ON a.email = r.account
    WHERE r.event_id = ? ORDER BY r.created_at ASC`);
  const receivedRatings = db.prepare(`SELECT r.id, r.event_id AS eventId, r.rater_user_id AS raterEmail,
    COALESCE(a.full_name, 'Peserta') AS raterName, r.score, r.comment, r.created_at AS createdAt
    FROM user_ratings r LEFT JOIN accounts a ON a.email = r.rater_user_id
    WHERE r.target_user_id = ? ORDER BY r.id DESC LIMIT 20`);
  const ratingsByRaterInEvent = db.prepare('SELECT target_user_id AS targetEmail, score, comment, created_at AS createdAt FROM user_ratings WHERE event_id = ? AND rater_user_id = ?');
  const insertRating = db.prepare('INSERT INTO user_ratings (event_id, rater_user_id, target_user_id, score, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const ratingAgg = db.prepare('SELECT COALESCE(AVG(score), 0) AS avgRating, COUNT(*) AS ratingCount FROM user_ratings WHERE target_user_id = ?');
  const updateAccountRating = db.prepare('UPDATE accounts SET avg_rating = ?, rating_count = ? WHERE email = ?');
  const activatePlusStmt = db.prepare("UPDATE accounts SET subscription_tier = 'PLUS', subscription_started_at = ? WHERE email = ?");
  const cancelPlusStmt = db.prepare("UPDATE accounts SET subscription_tier = 'FREE', subscription_started_at = NULL WHERE email = ?");
  const insertOrder = db.prepare('INSERT INTO subscription_orders (id, user_id, plan_code, amount_idr, status, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const listOrders = db.prepare('SELECT id, plan_code AS planCode, amount_idr AS amountIdr, status, created_at AS createdAt FROM subscription_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 10');

  function statsForAccount(account: string) {
    const regs = userRegistrations.all(account) as { id: string; eventId: string; participants: number; createdAt: string }[];
    const distinctEvents = new Set(regs.map(r => r.eventId));
    const provinces = new Set<string>();
    const registrations = regs.map(r => {
      const event = catalog.getEvent(r.eventId);
      const dest = event ? catalog.getDestination(event.destinationId) : undefined;
      if (dest?.province) provinces.add(dest.province);
      return {
        id: r.id,
        eventId: r.eventId,
        eventTitle: event?.title ?? r.eventId,
        destinationName: dest?.name ?? '',
        province: dest?.province ?? '',
        participants: r.participants,
        createdAt: r.createdAt,
      };
    });
    return {
      completedEventsCount: distinctEvents.size,
      provincesVisitedCount: provinces.size,
      visitedProvinces: [...provinces],
      registrations,
    };
  }

  function resolveAccountEmail(identifier: string) {
    const cleaned = decodeURIComponent(identifier).trim().toLowerCase();
    if (cleaned.includes('@')) {
      const row = profileRow.get(cleaned) as { email: string } | undefined;
      return row?.email ?? null;
    }
    const rows = allAccountEmails.all() as { email: string }[];
    return rows.find(r => publicUserId(r.email) === cleaned)?.email ?? null;
  }

  function buildProfile(email: string) {
    const row = profileRow.get(email) as {
      email: string; fullName: string; bio: string; subscriptionTier: SubscriptionTier;
      subscriptionStartedAt: string | null; avgRating: number; ratingCount: number;
    } | undefined;
    if (!row) return null;
    const stats = statsForAccount(row.email);
    const avgRating = Math.round(Number(row.avgRating) * 100) / 100;
    const badge = computeBadgeTier({
      completedEventsCount: stats.completedEventsCount,
      provincesVisitedCount: stats.provincesVisitedCount,
      avgRating,
    });
    const ratings = (receivedRatings.all(row.email) as {
      id: number; eventId: string; raterEmail: string; raterName: string; score: number; comment: string; createdAt: string;
    }[]).map(r => ({
      id: r.id,
      eventId: r.eventId,
      eventTitle: catalog.getEvent(r.eventId)?.title ?? r.eventId,
      raterUserId: publicUserId(r.raterEmail),
      raterName: r.raterName,
      score: r.score,
      comment: r.comment,
      createdAt: r.createdAt,
    }));
    const orders = listOrders.all(row.email) as {
      id: string; planCode: string; amountIdr: number; status: string; createdAt: string;
    }[];
    return {
      userId: publicUserId(row.email),
      email: row.email,
      fullName: row.fullName,
      bio: row.bio,
      subscriptionTier: row.subscriptionTier,
      subscriptionStartedAt: row.subscriptionStartedAt,
      avgRating,
      ratingCount: Number(row.ratingCount),
      completedEventsCount: stats.completedEventsCount,
      provincesVisitedCount: stats.provincesVisitedCount,
      visitedProvinces: stats.visitedProvinces,
      badge,
      recentRatings: ratings,
      registrations: stats.registrations,
      subscriptionOrders: orders,
    };
  }

  function ensureAccount(email: string, fallbackName = 'Akun Demo') {
    if (!profileRow.get(email)) {
      ensureAccountRow.run(email, fallbackName, 'demo-profile', 'demo-managed');
    }
  }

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
    profile: {
      getOwn(email: string, fallbackName?: string) {
        if (fallbackName) ensureAccount(email, fallbackName);
        return buildProfile(email);
      },
      updateOwn(email: string, input: { fullName?: string; bio?: string }, fallbackName?: string) {
        if (fallbackName) ensureAccount(email, fallbackName);
        const current = profileRow.get(email) as { fullName: string; bio: string } | undefined;
        if (!current) return null;
        updateProfileStmt.run(input.fullName ?? current.fullName, input.bio ?? current.bio, email);
        return buildProfile(email);
      },
      getPublic(identifier: string) {
        const email = resolveAccountEmail(identifier);
        if (!email) return null;
        const full = buildProfile(email);
        if (!full) return null;
        return {
          userId: full.userId,
          fullName: full.fullName,
          bio: full.bio,
          subscriptionTier: full.subscriptionTier,
          avgRating: full.avgRating,
          ratingCount: full.ratingCount,
          completedEventsCount: full.completedEventsCount,
          provincesVisitedCount: full.provincesVisitedCount,
          visitedProvinces: full.visitedProvinces,
          badge: full.badge,
          recentRatings: full.recentRatings,
        };
      },
    },
    social: {
      listEventParticipants(eventId: string, viewerEmail?: string) {
        const rows = eventRegistrations.all(eventId) as {
          account: string; registrationName: string; participants: number; registeredAt: string;
          accountName: string | null; bio: string; subscriptionTier: SubscriptionTier;
          avgRating: number; ratingCount: number;
        }[];
        const viewerIsParticipant = viewerEmail ? Boolean(exists.get(eventId, viewerEmail)) : false;
        const given = viewerEmail
          ? new Map(
              (ratingsByRaterInEvent.all(eventId, viewerEmail) as {
                targetEmail: string; score: number; comment: string; createdAt: string;
              }[]).map(r => [r.targetEmail, { score: r.score, comment: r.comment, createdAt: r.createdAt }]),
            )
          : new Map();
        const items = rows.map(row => {
          const stats = statsForAccount(row.account);
          const avgRating = Math.round(Number(row.avgRating) * 100) / 100;
          const badge = computeBadgeTier({
            completedEventsCount: stats.completedEventsCount,
            provincesVisitedCount: stats.provincesVisitedCount,
            avgRating,
          });
          const myRating = given.get(row.account) ?? null;
          return {
            userId: publicUserId(row.account),
            fullName: row.accountName || row.registrationName,
            bio: row.bio,
            participants: row.participants,
            registeredAt: row.registeredAt,
            subscriptionTier: row.subscriptionTier,
            avgRating,
            ratingCount: Number(row.ratingCount),
            completedEventsCount: stats.completedEventsCount,
            provincesVisitedCount: stats.provincesVisitedCount,
            badge,
            isSelf: viewerEmail === row.account,
            canRate: Boolean(viewerIsParticipant && viewerEmail !== row.account && !myRating),
            myRating,
          };
        });
        return { viewerIsParticipant, items };
      },
      submitRating(eventId: string, raterEmail: string, targetIdentifier: string, score: number, comment = '') {
        const targetEmail = resolveAccountEmail(targetIdentifier);
        if (!targetEmail) return { status: 404 as const, code: 'USER_NOT_FOUND', error: 'Peserta tidak ditemukan.' };
        if (targetEmail === raterEmail) {
          return { status: 400 as const, code: 'CANNOT_RATE_SELF', error: 'Tidak dapat memberi rating kepada diri sendiri.' };
        }
        db.exec('BEGIN IMMEDIATE');
        try {
          if (!exists.get(eventId, raterEmail)) {
            return { status: 403 as const, code: 'NOT_EVENT_PARTICIPANT', error: 'Hanya peserta terdaftar pada sesi ini yang dapat memberi rating.' };
          }
          if (!exists.get(eventId, targetEmail)) {
            return { status: 404 as const, code: 'TARGET_NOT_PARTICIPANT', error: 'Pengguna tujuan bukan peserta pada sesi ini.' };
          }
          ensureAccount(raterEmail, 'Peserta');
          ensureAccount(targetEmail, 'Peserta');
          const createdAt = new Date().toISOString();
          try {
            insertRating.run(eventId, raterEmail, targetEmail, score, comment, createdAt);
          } catch (error) {
            const msg = error instanceof Error ? error.message : '';
            if (msg.includes('UNIQUE') || msg.includes('constraint')) {
              return { status: 409 as const, code: 'ALREADY_RATED', error: 'Anda sudah memberi rating untuk peserta ini pada sesi yang sama.' };
            }
            throw error;
          }
          const agg = ratingAgg.get(targetEmail) as { avgRating: number; ratingCount: number };
          const roundedAvg = Math.round(Number(agg.avgRating) * 100) / 100;
          const totalCount = Number(agg.ratingCount);
          updateAccountRating.run(roundedAvg, totalCount, targetEmail);
          db.exec('COMMIT');
          const stats = statsForAccount(targetEmail);
          const badge = computeBadgeTier({
            completedEventsCount: stats.completedEventsCount,
            provincesVisitedCount: stats.provincesVisitedCount,
            avgRating: roundedAvg,
          });
          return {
            status: 201 as const,
            rating: {
              eventId,
              raterUserId: publicUserId(raterEmail),
              targetUserId: publicUserId(targetEmail),
              score,
              comment,
              createdAt,
            },
            targetSummary: {
              userId: publicUserId(targetEmail),
              avgRating: roundedAvg,
              ratingCount: totalCount,
              badge,
            },
          };
        } finally {
          if (db.isTransaction) db.exec('ROLLBACK');
        }
      },
    },
    subscription: {
      activatePlus(email: string, fallbackName = 'Peserta') {
        ensureAccount(email, fallbackName);
        db.exec('BEGIN IMMEDIATE');
        try {
          const now = new Date().toISOString();
          activatePlusStmt.run(now, email);
          const order = {
            id: randomUUID(),
            planCode: 'NUSAJEJAK_PLUS',
            amountIdr: 29000,
            status: 'ACTIVE',
            createdAt: now,
          };
          insertOrder.run(order.id, email, order.planCode, order.amountIdr, order.status, order.createdAt);
          db.exec('COMMIT');
          return { order, profile: buildProfile(email) };
        } finally {
          if (db.isTransaction) db.exec('ROLLBACK');
        }
      },
      cancelPlus(email: string, fallbackName = 'Peserta') {
        ensureAccount(email, fallbackName);
        cancelPlusStmt.run(email);
        return buildProfile(email);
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
        ensureAccount(account, input.fullName);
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

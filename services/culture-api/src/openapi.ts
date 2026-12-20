import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { Router } from 'express';

const assetRoot = dirname(createRequire(import.meta.url).resolve('swagger-ui-dist/package.json'));

const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const string = { type: 'string' };
const integer = { type: 'integer' };
const boolean = { type: 'boolean' };
const date = { type: 'string', format: 'date-time' };
const url = { type: 'string', format: 'uri' };
const email = { type: 'string', format: 'email', maxLength: 120 };
const name = { type: 'string', minLength: 2, maxLength: 80 };
const closedObject = (properties: Record<string, unknown>, required = Object.keys(properties)) =>
  ({ type: 'object', additionalProperties: false, properties, required });
const array = (items: unknown) => ({ type: 'array', items });
const status = (value: string) => ({ type: 'string', enum: [value] });
const idParameter = (description: string, example: string) => ({
  in: 'path', name: 'id', required: true, description, schema: string, example,
});
const response = (description: string, schema: unknown, example?: unknown) => ({
  description, content: { 'application/json': { schema, ...(example === undefined ? {} : { example }) } },
});
const error = (description: string, code: string, message: string) => response(description, ref('Error'), { error: message, code });
const json = (schema: unknown, example: unknown) => ({
  required: true, content: { 'application/json': { schema, example } },
});
const unavailable = error('Penyimpanan sedang sibuk. Coba kembali.', 'STORAGE_BUSY', 'Penyimpanan sibuk. Coba lagi.');
const internal = error('Kesalahan internal.', 'INTERNAL_ERROR', 'Kesalahan server.');
const sessionRequired = error('Sesi hilang, tidak valid, dicabut, atau kedaluwarsa.', 'SESSION_REQUIRED', 'Silakan masuk kembali.');
const noEvent = error('ID tidak ditemukan atau kegiatan masih draf.', 'EVENT_NOT_FOUND', 'Kegiatan tidak ditemukan.');
const authLimited = {
  ...error('Batas percobaan per email, proses autentikasi sibuk, atau batas sesi akun tercapai.', 'AUTH_LIMIT', 'Terlalu banyak percobaan. Coba lagi nanti.'),
  headers: { 'Retry-After': { description: 'Detik hingga percobaan berikutnya, bila tersedia.', schema: integer } },
};
const writeErrors = {
  413: error('Badan permintaan melebihi 16 KiB.', 'PAYLOAD_TOO_LARGE', 'Permintaan terlalu besar.'),
  415: error('Content-Type harus application/json.', 'UNSUPPORTED_MEDIA_TYPE', 'Gunakan Content-Type application/json.'),
  503: unavailable, 500: internal,
};
const protectedOperation = { security: [{ bearerSession: [] }] };
const destinationExample = {
  id: 'wae-rebo', slug: 'wae-rebo', isSample: true, name: 'Kampung Adat Wae Rebo',
  province: 'Nusa Tenggara Timur', regency: 'Kabupaten Manggarai', category: 'Kampung adat',
  summary: 'Kampung adat Manggarai di dataran tinggi yang dikenal dengan rumah kerucut Mbaru Niang.',
  overview: 'Wae Rebo berada di pegunungan Flores bagian barat. Rumah adat Mbaru Niang merupakan bagian dari warisan budaya masyarakat Manggarai.',
  etiquette: ['Ikuti arahan warga dan pemandu setempat.', 'Minta izin sebelum memotret warga, rumah, atau upacara adat.', 'Bawa kembali sampah Anda.'],
  latitude: -8.77, longitude: 120.28416667,
};
const eventExample = {
  id: 'demo-tari', destinationId: 'ubud', title: 'Lokakarya Tari Bali',
  description: 'Kegiatan contoh untuk mengenal gerak dasar tari Bali.', meetingPoint: 'Balai komunitas (contoh)',
  isSample: true, startAt: '2030-06-15T02:00:00Z', endAt: '2030-06-15T04:00:00Z',
  capacity: 12, status: 'PUBLISHED', registeredCount: 0, spotsLeft: 12, registrationOpen: true,
  destination: {
    id: 'ubud', slug: 'ubud', isSample: true, name: 'Ubud', province: 'Bali', regency: 'Gianyar', category: 'Seni',
    summary: 'Seni pertunjukan dan kriya di Bali.', overview: 'Jelajahi karya perajin dan seni pertunjukan setempat.',
    etiquette: ['Minta izin sebelum memotret.'],
  },
};
const profileExample = { email: 'peserta@example.test', fullName: 'Peserta Contoh' };
const expiry = { type: 'integer', format: 'int64', description: 'Unix epoch dalam milidetik.' };
const sessionExample = { ...profileExample, expiresAt: 1900000000000 };
const health = { get: { tags: ['Operasional'], summary: 'Periksa proses API', responses: { 200: response('Proses aktif.', closedObject({ status: status('ok') }), { status: 'ok' }) } } };
const ready = { get: { tags: ['Operasional'], summary: 'Periksa akses penyimpanan', responses: {
  200: response('Penyimpanan tersedia.', closedObject({ status: status('ready') }), { status: 'ready' }),
  503: error('SQLite tidak siap.', 'NOT_READY', 'Penyimpanan belum siap.'),
} } };

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'NusaJejak Culture API', version: '1.1.0',
    description: 'Katalog destinasi, narasi, dan kegiatan budaya Indonesia. Rute baca katalog terbuka untuk mitra. Kegiatan dengan isSample=true adalah simulasi akademik. Reservasi dan sesi memakai autentikasi pengguna.',
  },
  servers: [{ url: '/', description: 'Origin saat ini' }, { url: 'https://nusajejak.stei.site', description: 'Produksi' }],
  paths: {
    '/health': health, '/ready': ready, '/api/health': health, '/api/ready': ready,
    '/api/destinations': {
      get: { tags: ['Destinasi'], summary: 'Daftar destinasi', responses: {
        200: response('Katalog dengan ID stabil, tanpa narasi panjang.', closedObject({ items: array(ref('Destination')) }), { items: [destinationExample] }),
        500: internal,
      } },
    },
    '/api/partner/destinations': {
      get: {
        tags: ['Mitra'],
        summary: 'Daftar destinasi untuk mitra (X-API-Key)',
        description: 'Endpoint khusus mitra yang dilindungi oleh header X-API-Key dari PARTNER_API_KEYS.',
        security: [{ ApiKeyAuth: [] }],
        responses: {
          200: response('Katalog dengan ID stabil untuk mitra.', closedObject({ items: array(ref('Destination')) }), { items: [destinationExample] }),
          401: error('Header X-API-Key kosong atau tidak cocok.', 'INVALID_API_KEY', 'API key mitra tidak valid.'),
          500: internal,
        },
      },
    },
    '/api/destinations/{id}': {
      get: { tags: ['Destinasi'], summary: 'Detail destinasi dan narasi budaya', parameters: [idParameter('ID atau slug destinasi.', 'wae-rebo')], responses: {
        200: response('Detail, narasi jika tersedia, dan kegiatan terbit terkait.', ref('DestinationDetail'), { ...destinationExample,
          narrative: {
            title: 'Pelestarian rumah Mbaru Niang',
            body: 'Warga Wae Rebo dan para arsitek bekerja sama membangun kembali tujuh rumah adat dengan teknik setempat. UNESCO memberikan Award of Excellence kepada proyek pelestarian ini pada 2012.',
            sourceLabel: 'UNESCO · Penghargaan Pelestarian 2012',
            sourceUrl: 'https://articles.unesco.org/sites/default/files/medias/fichiers/2023/06/2012-winners.pdf',
          }, events: [] }),
        404: error('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND', 'Destinasi tidak ditemukan.'),
        503: unavailable, 500: internal,
      } },
    },
    '/api/events': {
      get: { tags: ['Kegiatan'], summary: 'Daftar kegiatan terbit', parameters: [
        { in: 'query', name: 'destinationId', description: 'ID destinasi.', schema: { ...string, minLength: 1 }, example: 'ubud' },
        { in: 'query', name: 'upcoming', description: 'Gunakan true untuk kegiatan yang belum selesai, termasuk yang masih berlangsung.', schema: { type: 'string', enum: ['true', 'false'] } },
      ], responses: {
        200: response('Kegiatan terbit diurutkan berdasarkan waktu mulai.', closedObject({ items: array(ref('Event')) }), { items: [eventExample] }),
        400: error('Nama atau nilai filter tidak valid.', 'INVALID_FILTER', 'Filter kegiatan tidak valid.'),
        503: unavailable, 500: internal,
      } },
    },
    '/api/events/{id}': {
      get: { tags: ['Kegiatan'], summary: 'Detail kegiatan dan kuota', parameters: [idParameter('ID kegiatan.', 'demo-tari')], responses: {
        200: response('Kegiatan terbit atau dibatalkan beserta ketersediaan saat permintaan.', ref('Event'), eventExample),
        404: noEvent, 503: unavailable, 500: internal,
      } },
    },
    '/api/events/{id}/register': {
      post: { ...protectedOperation, tags: ['Kegiatan'], summary: 'Daftar kegiatan',
        description: 'Satu pendaftaran per akun untuk tiap kegiatan. Kegiatan harus berstatus PUBLISHED, belum dimulai, dan memiliki sisa tempat yang cukup. Jumlah tempat dihitung berdasarkan peserta.',
        parameters: [idParameter('ID kegiatan.', 'demo-tari')],
        requestBody: json(ref('RegistrationInput'), { ...profileExample, phone: '081234567890', participants: 2, agree: true }),
        responses: {
          201: response('Bukti pendaftaran. Data kontak tidak disertakan.', ref('Receipt'), {
            id: '8a58d8e3-21a7-445c-95e5-933701502e8e', eventId: 'demo-tari', participants: 2, createdAt: '2026-12-03T03:00:00.000Z', status: 'CONFIRMED',
          }),
          400: error('JSON atau data peserta tidak valid.', 'INVALID_REGISTRATION', 'Data peserta tidak valid.'),
          401: sessionRequired, 404: noEvent, 409: error('Pendaftaran ganda, ditutup, atau kuota tidak cukup.', 'REGISTRATION_CONFLICT', 'Kuota kegiatan sudah penuh.'),
          ...writeErrors,
        },
      },
    },
    '/api/events/{id}/participants': {
      get: {
        tags: ['Social Trust'],
        summary: 'Daftar peserta kegiatan dengan lencana & rating kepercayaan',
        parameters: [idParameter('ID kegiatan.', 'demo-tari')],
        security: [{}, { bearerSession: [] }],
        responses: {
          200: response('Daftar peserta aman tanpa nomor telepon/email pribadi.', { type: 'object' }),
          404: noEvent, 503: unavailable, 500: internal,
        },
      },
    },
    '/api/events/{id}/ratings': {
      post: {
        ...protectedOperation,
        tags: ['Social Trust'],
        summary: 'Beri two-way rating untuk sesama peserta pada suatu kegiatan',
        parameters: [idParameter('ID kegiatan.', 'demo-tari')],
        requestBody: json(ref('UserRatingInput'), { targetUserId: 'u_0123456789ab', score: 5, comment: 'Sangat ramah dan menghormati adat setempat.' }),
        responses: {
          201: response('Rating tersimpan dan ringkasan reputasi peserta diperbarui.', { type: 'object' }),
          400: error('Input tidak valid atau menilai diri sendiri.', 'CANNOT_RATE_SELF', 'Tidak dapat memberi rating kepada diri sendiri.'),
          401: sessionRequired,
          403: error('Pengirim bukan peserta sesi.', 'NOT_EVENT_PARTICIPANT', 'Hanya peserta terdaftar pada sesi ini yang dapat memberi rating.'),
          404: noEvent,
          409: error('Sudah pernah menilai peserta ini pada sesi ini.', 'ALREADY_RATED', 'Anda sudah memberi rating untuk peserta ini pada sesi yang sama.'),
          ...writeErrors,
        },
      },
    },
    '/api/profile': {
      get: { ...protectedOperation, tags: ['Profil & Langganan'], summary: 'Ambil profil Paspor Budaya, lencana, rating, dan langganan sendiri',
        responses: { 200: response('Profil lengkap pengguna.', { type: 'object' }), 401: sessionRequired, 503: unavailable, 500: internal } },
      patch: { ...protectedOperation, tags: ['Profil & Langganan'], summary: 'Perbarui nama lengkap atau bio peserta',
        requestBody: json(ref('ProfileUpdateInput'), { bio: 'Penikmat seni tradisi dan kriya Nusantara.' }),
        responses: { 200: response('Profil diperbarui.', { type: 'object' }), 400: error('Data profil tidak valid.', 'INVALID_PROFILE', 'Data profil tidak valid.'), 401: sessionRequired, ...writeErrors } },
    },
    '/api/users/{id}': {
      get: { tags: ['Social Trust'], summary: 'Lihat profil kepercayaan publik peserta',
        parameters: [idParameter('ID publik peserta.', 'u_0123456789ab')],
        responses: { 200: response('Profil kepercayaan publik.', { type: 'object' }), 404: error('Peserta tidak ditemukan.', 'USER_NOT_FOUND', 'Profil peserta tidak ditemukan.'), 503: unavailable, 500: internal } },
    },
    '/api/subscriptions/plus': {
      get: { ...protectedOperation, tags: ['Profil & Langganan'], summary: 'Status paket NusaJejak+ dan histori pesanan',
        responses: { 200: response('Detail langganan NusaJejak+.', { type: 'object' }), 401: sessionRequired, 503: unavailable, 500: internal } },
      post: { ...protectedOperation, tags: ['Profil & Langganan'], summary: 'Aktifkan langganan NusaJejak+ (demo)',
        responses: { 201: response('Langganan NusaJejak+ diaktifkan.', { type: 'object' }), 401: sessionRequired, 503: unavailable, 500: internal } },
      delete: { ...protectedOperation, tags: ['Profil & Langganan'], summary: 'Nonaktifkan langganan NusaJejak+ (demo)',
        responses: { 200: response('Langganan dikembalikan ke FREE.', { type: 'object' }), 401: sessionRequired, 503: unavailable, 500: internal } },
    },
    '/api/auth/register': {
      post: { tags: ['Akun'], summary: 'Buat akun',
        description: 'Email normalisasi huruf kecil dan harus unik. Pembuatan akun tidak menerbitkan sesi.',
        requestBody: json(ref('SignupInput'), { ...profileExample, password: 'contoh-sandi-untuk-lokal' }),
        responses: {
          201: response('Akun dibuat.', ref('Profile'), profileExample),
          400: error('JSON atau data akun tidak valid.', 'INVALID_SIGNUP', 'Data akun tidak valid.'),
          409: error('Email telah dipakai.', 'EMAIL_IN_USE', 'Email sudah digunakan.'), 429: authLimited, ...writeErrors,
        },
      },
    },
    '/api/auth/login': {
      post: { tags: ['Akun'], summary: 'Masuk dan terbitkan sesi satu jam',
        requestBody: json(ref('LoginInput'), { email: profileExample.email, password: 'contoh-sandi-untuk-lokal' }),
        responses: {
          200: response('Kirim token melalui Authorization: Bearer <token>. Token contoh tidak aktif.', ref('Login'), { ...sessionExample, token: '0'.repeat(64) }),
          400: error('JSON atau format login tidak valid.', 'INVALID_LOGIN', 'Email atau kata sandi tidak valid.'),
          401: error('Kredensial tidak cocok.', 'INVALID_CREDENTIALS', 'Email atau kata sandi salah.'),
          429: authLimited, ...writeErrors,
        },
      },
    },
    '/api/auth/session': {
      get: { ...protectedOperation, tags: ['Akun'], summary: 'Pulihkan sesi',
        responses: { 200: response('Identitas sesi yang masih aktif.', ref('Session'), sessionExample), 401: sessionRequired, 503: unavailable, 500: internal } },
      delete: { tags: ['Akun'], summary: 'Cabut sesi',
        security: [{}, { bearerSession: [] }],
        description: 'Kirim token untuk mencabut sesi tersebut. Operasi idempoten dan juga menerima permintaan tanpa token.',
        responses: { 200: response('Status keluar.', closedObject({ status: status('signed_out') }), { status: 'signed_out' }), 503: unavailable, 500: internal } },
    },
    '/api/auth/forgot-password': {
      post: { tags: ['Akun'], summary: 'Minta token pemulihan kata sandi',
        description: 'Mengembalikan pesan netral untuk mencegah account enumeration. Pada mode non-produksi atau DEMO_RESET_TOKEN=true, menyertakan debugToken.',
        requestBody: json(ref('ForgotPasswordInput'), { email: profileExample.email }),
        responses: {
          200: response('Permintaan diproses dengan respons netral.', ref('ForgotPasswordResponse'), {
            message: 'Jika email terdaftar, kode pemulihan telah dikirim.',
          }),
          400: error('Format email tidak valid.', 'INVALID_FORGOT_PASSWORD', 'Format email tidak valid.'),
          429: authLimited, ...writeErrors,
        },
      },
    },
    '/api/auth/reset-password': {
      post: { tags: ['Akun'], summary: 'Perbarui kata sandi dengan token pemulihan',
        description: 'Memvalidasi token sekali pakai (berlaku 15 menit), memperbarui hash kata sandi, dan mencabut seluruh sesi lama.',
        requestBody: json(ref('ResetPasswordInput'), {
          email: profileExample.email, token: 'a'.repeat(48), newPassword: 'sandi-baru-aman',
        }),
        responses: {
          200: response('Kata sandi diperbarui.', closedObject({ message: string }), { message: 'Kata sandi berhasil diperbarui.' }),
          400: error('Input tidak valid atau token tidak cocok/kedaluwarsa.', 'INVALID_RESET_TOKEN', 'Token pemulihan tidak valid atau sudah kedaluwarsa.'),
          429: authLimited, ...writeErrors,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerSession: { type: 'http', scheme: 'bearer', description: 'Token sesi buram yang diperoleh dari login.' },
      ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'X-API-Key', description: 'Kunci API mitra dari PARTNER_API_KEYS.' },
    },
    schemas: {
      Error: closedObject({ error: string, code: string, fields: { type: 'object', additionalProperties: array(string) } }, ['error', 'code']),
      Destination: { type: 'object', properties: destinationProperties(), required: [
        'id', 'slug', 'isSample', 'name', 'province', 'regency', 'category', 'summary', 'overview', 'etiquette',
      ] },
      DestinationDetail: { allOf: [ref('Destination'), { type: 'object', properties: {
        narrative: closedObject({ title: string, body: string, sourceLabel: string, sourceUrl: url }), events: array(ref('Event')),
      }, required: ['events'] }] },
      Event: closedObject({
        id: string, destinationId: string, title: string, description: string, meetingPoint: string,
        isSample: boolean, startAt: date, endAt: date, capacity: { ...integer, minimum: 1, nullable: true },
        status: { type: 'string', enum: ['PUBLISHED', 'CANCELLED'] }, registeredCount: { ...integer, minimum: 0 },
        spotsLeft: { ...integer, minimum: 0, nullable: true }, registrationOpen: boolean, destination: ref('Destination'),
      }),
      SignupInput: closedObject({ email, fullName: name, password: { ...string, format: 'password', minLength: 12, maxLength: 128 } }),
      LoginInput: closedObject({ email, password: { ...string, format: 'password', minLength: 8, maxLength: 128 } }),
      ForgotPasswordInput: closedObject({ email }),
      ForgotPasswordResponse: { type: 'object', additionalProperties: false, properties: { message: string, debugToken: string }, required: ['message'] },
      ResetPasswordInput: closedObject({
        email, token: { ...string, minLength: 1, maxLength: 128 }, newPassword: { ...string, format: 'password', minLength: 8, maxLength: 128 },
      }),
      Profile: closedObject({ email, fullName: name }),
      Session: closedObject({ email, fullName: { ...name, nullable: true }, expiresAt: expiry }),
      Login: closedObject({ email, fullName: { ...name, nullable: true }, expiresAt: expiry, token: { ...string, pattern: '^[a-f0-9]{64}$' } }),
      RegistrationInput: closedObject({
        fullName: name, email, phone: { ...string, pattern: '^(\\+62|62|0)8[0-9]{7,12}$' },
        participants: { oneOf: [{ ...integer, minimum: 1, maximum: 10 }, { ...string, pattern: '^0*(?:[1-9]|10)$' }] },
        note: { ...string, maxLength: 500 }, agree: { ...boolean, enum: [true] },
      }, ['fullName', 'email', 'phone', 'participants', 'agree']),
      ProfileUpdateInput: { type: 'object', additionalProperties: false, properties: { fullName: name, bio: { ...string, maxLength: 280 } } },
      UserRatingInput: closedObject({
        targetUserId: { ...string, minLength: 1, maxLength: 120 },
        score: { ...integer, minimum: 1, maximum: 5 },
        comment: { ...string, maxLength: 400 },
      }, ['targetUserId', 'score']),
      Receipt: closedObject({ id: { ...string, format: 'uuid' }, eventId: string, participants: integer, createdAt: date, status: status('CONFIRMED') }),
    },
  },
};

function destinationProperties() {
  return {
    id: string, slug: string, name: string, province: string, regency: string, category: string,
    summary: string, overview: string, etiquette: array(string), isSample: boolean,
    latitude: { type: 'number', minimum: -90, maximum: 90 }, longitude: { type: 'number', minimum: -180, maximum: 180 },
    coverImageUrl: url, coverCredit: string, coverSourceUrl: url, coverAsset: string,
  };
}

export function createDocsRouter() {
  const router = Router({ strict: true });
  router.get('/openapi.json', (_req, res) => res.json(openapi));
  router.get('/docs', (_req, res) => res.redirect(308, 'docs/'));
  router.get('/docs/', (_req, res) => res
    .set('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://nusajejak.stei.site; base-uri 'none'; frame-ancestors 'none'")
    .set('X-Content-Type-Options', 'nosniff')
    .type('html').send(`<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NusaJejak Culture API</title><link rel="stylesheet" href="./swagger-ui.css"></head>
<body><div id="swagger-ui"></div><script src="./swagger-ui-bundle.js"></script><script src="./init.js"></script></body></html>`));
  for (const file of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    router.get('/docs/' + file, (_req, res) => res.sendFile(file, { root: assetRoot, maxAge: '1h' }));
  }
  router.get('/docs/init.js', (_req, res) => res.type('js').send(
    "SwaggerUIBundle({url:'../openapi.json',dom_id:'#swagger-ui',validatorUrl:null,persistAuthorization:false,queryConfigEnabled:false});",
  ));
  return router;
}


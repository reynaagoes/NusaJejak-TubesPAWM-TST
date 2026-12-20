# NusaJejak — Culture Exchange & Rangkai Jejak (Kelompok K02)

**NusaJejak** adalah aplikasi mobile dan ekosistem API pertukaran budaya Indonesia untuk **Tugas Besar Teknologi Sistem Terintegrasi (TST) × Pengembangan Aplikasi Web & Mobile (PAWM)** — ITB 2026.

- **Tim (Kelompok K02):** Muhammad Reyna Athallah Agoes & Geodipa
- **Download APK Rilis (`Aplikasi_Release.apk`):** [GitHub Releases · NusaJejak](https://github.com/reynaagoes/NusaJejak-TubesPAWM-TST/releases)
- **Dokumentasi Tambahan:** [Arsitektur & DDD](documentation/ARCHITECTURE.md) · [Kontrak Mitra](documentation/PARTNERS.md) · [Deployment & Rollback](documentation/DEPLOYMENT.md) · [Storyboard Demo](documentation/DEMO.md)

> **Catatan Data:** Sebagian katalog destinasi, kegiatan (`isSample: true`), dan transaksi Trip Pass merupakan data contoh/simulasi akademik.

---

## Fitur Utama

1. **Autentikasi & Pemulihan Kata Sandi Aman** — Registrasi, login, pemulihan/pencabutan sesi, serta *Lupa/Reset Kata Sandi* (`POST /api/auth/forgot-password` & `POST /api/auth/reset-password`). Password di-hash menggunakan `scrypt` (`N=2^14, r=8, p=5`), token sesi acak 64-hex disimpan sebagai hash `SHA-256` di SQLite (TTL 1 jam, token reset TTL 15 menit), dan sisi mobile menyimpan sesi menggunakan `expo-secure-store` (iOS/Android).
2. **Katalog 11 Destinasi Budaya & Panduan Etika Adat** — Pencarian, filter provinsi/kategori, bookmark tersimpan lokal, narasi sejarah bersumber, serta panduan etika adat.
3. **Rangkai Jejak (3 Sumber + Live-First Cached Snapshot Fallback)** — Orkestrasi `journey-api` yang menggabungkan destinasi NusaJejak dengan **Senandika Sunyi** (kurasi *slow-travel* Bali) dan **NEX · LangkahBelajar** (panduan belajar keluarga). Selalu mencoba endpoint *live* terlebih dahulu (timeout 4,5 detik); bila mitra tidak terjangkau, otomatis menyajikan *cached snapshot* terakhir beserta label jujur *"Data tersimpan terakhir · Mitra offline"* dan tombol *"Muat ulang live"*. Tambahkan `?strict=true` untuk menguji mode degradasi murni tanpa snapshot.
4. **Kegiatan Komunitas & Cultural Social Trust (Bebas PII)** — Jadwal lokakarya dengan kuota *real-time*, pendaftaran tersimpan di SQLite, daftar peserta menggunakan `userId` hash buram (tanpa membocorkan email/nomor HP), profil publik peserta, serta **Two-Way Rating** (bintang 1–5 + ulasan) antar peserta sesi.
5. **Paspor Budaya (Sistem XP & 4 Emblem Medali)** — Perhitungan XP deterministik dari aktivitas nyata (+150 XP/sesi selesai, +100 XP/provinsi baru, +40 XP/ulasan diterima, +80 XP bonus reputasi ≥ 4,5) menuju 4 tier berbasis reputasi (*bukan pay-to-win*): **Perintis (Bronze)**, **Penjelajah (Silver)**, **Pelestari (Gold)**, dan **Duta Budaya (Platinum)**.
6. **NusaJejak Trip Pass (Simulasi)** — Opsi hemat sekali bayar tanpa perpanjangan otomatis: **Rp15.000 / 30 hari** atau **Rp49.000 / 1 tahun** (bebas biaya platform Rp3.000/sesi & prioritas kuota lokakarya).

---

## Arsitektur & Tautan Live

| Komponen | Hosting / Infrastruktur | Tautan Live |
| --- | --- | --- |
| **`culture-api`** (REST API + SQLite WAL) | STB Docker Compose + Cloudflare Tunnel + Backup VM | [`https://nusajejak.stei.site`](https://nusajejak.stei.site) |
| **Swagger UI / OpenAPI 3.0.3** | Terpasang di `culture-api` | [`https://nusajejak.stei.site/api/docs`](https://nusajejak.stei.site/api/docs) · [`/api/openapi.json`](https://nusajejak.stei.site/api/openapi.json) |
| **`journey-api`** (Orchestrator 3 Sumber) | Vercel Serverless (`src/app.mjs`) | [`https://nusa-jejak-tubes-pawm-tst.vercel.app`](https://nusa-jejak-tubes-pawm-tst.vercel.app) |
| **Mitra 1 · Senandika Sunyi (K02)** | Eksternal SET H | [`https://senandika-sunyi.stei.site/api/docs`](https://senandika-sunyi.stei.site/api/docs) |
| **Mitra 2 · NEX · LangkahBelajar (K02)** | Eksternal SET H | [`https://nex.stei.site/api/docs`](https://nex.stei.site/api/docs) |
| **Aplikasi Mobile APK** | GitHub Releases (`Aplikasi_Release.apk`) | [Halaman Releases](https://github.com/reynaagoes/NusaJejak-TubesPAWM-TST/releases) |

### Skema Autentikasi & Otorisasi

| Skema OpenAPI | Mekanisme | Cakupan Endpoint |
| --- | --- | --- |
| `bearerSession` | HTTP `Authorization: Bearer <token>` (token sesi buram 64-hex, hash `SHA-256` di SQLite, TTL 1 jam) | `GET/DELETE /api/auth/session`, `GET/PATCH /api/profile`, `POST /api/events/:id/register`, `POST /api/events/:id/ratings`, `GET/POST/DELETE /api/subscriptions/plus` |
| `ApiKeyAuth` | Header `X-API-Key` dicocokkan dengan daftar `PARTNER_API_KEYS` di server | `GET /api/partner/destinations` |

> **Endpoint Publik:** `/health`, `/ready`, `/api/destinations`, `/api/destinations/:id`, `/api/events`, `/api/events/:id`, `/api/events/:id/participants` (bebas PII), dan `/api/users/:id` (bebas PII).

---

## Struktur Repositori

```text
NusaJejak-TubesPAWM-TST/
├── README.md
├── .env.example
├── apps/
│   └── mobile/                      # Expo SDK 58 · React Native 0.88 · Expo Router
│       ├── app/                     # Tabs (Beranda, Jelajahi, Kegiatan, Profil) & Stack detail
│       ├── assets/                  # icon.png, brand-mark.png, foto destinasi lokal
│       ├── src/                     # ApiService.js, session.tsx (SecureStore), components/, theme/
│       ├── test/                    # Tes unit Jest & adapter mitra
│       ├── app.json                 # id.nusajejak.tugas2 (v1.0.0, versionCode 1)
│       └── eas.json                 # Profil preview APK + env HTTPS produksi
├── services/
│   ├── culture-api/                 # Node.js 24.13+ · TypeScript · Express 5 · node:sqlite
│   │   ├── src/                     # app.ts, auth.ts, catalog.ts, domain.ts, openapi.ts, store.ts
│   │   ├── test/                    # Tes unit & HTTP (node --test)
│   │   └── Dockerfile
│   └── journey-api/                 # Orkestrator Rangkai Jejak (Vercel & Docker)
│       ├── src/                     # app.mjs, partners.mjs, snapshots.mjs, server.mjs
│       ├── test/                    # Tes live-first, cached snapshot, strict=true
│       └── Dockerfile
├── deploy/
│   ├── stb/                         # docker-compose.yml & cloudflared.example.yml
│   └── journey/                     # docker-compose.yml (alternatif non-STB)
└── documentation/                   # ARCHITECTURE, PARTNERS, DEPLOYMENT, DEMO
```

---

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| **Culture API** | Node.js ≥ 24.13, TypeScript 5.9, Express 5, Zod 4, `node:sqlite` (WAL), Swagger UI (`swagger-ui-dist`) |
| **Journey API** | Node.js ≥ 24.13 (ESM), Zod 4, Vercel Serverless / Docker |
| **Mobile App** | Expo SDK 58, React Native 0.88, React 19.3, Expo Router 58, `expo-secure-store`, `@expo/vector-icons`, AsyncStorage |
| **Kualitas & Uji** | `node --test`, Jest 30, TypeScript (`tsc --noEmit`), ESLint 9 |
| **Deployment** | Docker Compose v2, Cloudflare Tunnel, Vercel |

---

## Cara Menjalankan

Prasyarat: **Node.js 24.13+** dan npm.

### 1. Instalasi Dependensi

```bash
npm ci --prefix services/culture-api
npm ci --prefix services/journey-api
npm ci --prefix apps/mobile
```

### 2. Menjalankan Culture API (Lokal)

```powershell
Set-Location services/culture-api
$env:HOST = '127.0.0.1'
$env:PORT = '3000'
$env:WEB_ORIGIN = 'http://localhost:8081'
npm run dev
```

Uji kesiapan: buka `http://127.0.0.1:3000/ready` dan Swagger `http://127.0.0.1:3000/api/docs/`.

### 3. Menjalankan Culture API via Docker Compose (STB / Server)

Salin `.env.example` menjadi `.env`, isi variabel privat (`DEMO_EMAIL`, `DEMO_PASSWORD`, `PARTNER_API_KEYS`, dll.), lalu jalankan:

```sh
docker compose --env-file .env -f deploy/stb/docker-compose.yml config --quiet
docker compose --env-file .env -f deploy/stb/docker-compose.yml up -d --build
docker compose --env-file .env -f deploy/stb/docker-compose.yml ps
curl --fail http://127.0.0.1:3000/ready
```

### 4. Menjalankan Journey API (Lokal)

```powershell
Set-Location services/journey-api
$env:CULTURE_API_URL = 'https://nusajejak.stei.site'
$env:WEB_ORIGIN = 'http://localhost:8081'
# Opsional: set SENANDIKA_API_KEY dan NEX_API_KEY di environment privat
npm start
```

### 5. Menjalankan Aplikasi Mobile (Expo)

```bash
cd apps/mobile
npx expo start -c
```

Secara default, build APK produksi (`eas.json` profil `preview`) otomatis menggunakan:
- `EXPO_PUBLIC_CULTURE_API_URL=https://nusajejak.stei.site/api`
- `EXPO_PUBLIC_JOURNEY_API_URL=https://nusa-jejak-tubes-pawm-tst.vercel.app`

Untuk build APK Android bertanda tangan via EAS:

```bash
cd apps/mobile
npx eas-cli build --platform android --profile preview
```

---

## Akun Uji & Keamanan

- **Pendaftaran Akun Baru (Direkomendasikan untuk Dosen/Asisten):** Buka aplikasi → tab **Profil** → **Daftar Akun**, lalu buat akun uji dengan email dan kata sandi (minimal 12 karakter).
- **Akun Demo Opsional:** Dikonfigurasi hanya melalui variabel environment privat server (`DEMO_EMAIL` dan `DEMO_PASSWORD`) — **tidak** disimpan di repositori.
- **Reset Kata Sandi (Mode Demo):** Saat `DEMO_RESET_TOKEN=true` (non-produksi), `POST /api/auth/forgot-password` mengembalikan `debugToken` untuk demonstrasi tanpa SMTP.
- **Tidak Ada Rahasia di Repositori:** Seluruh `.env*`, keystore (`*.jks`, `*.keystore`), sertifikat (`*.pem`, `*.key`), token Cloudflare Tunnel, serta `PARTNER_API_KEYS` / `SENANDIKA_API_KEY` / `NEX_API_KEY` dikecualikan melalui `.gitignore` dan hanya disimpan pada environment server / Vercel.

---

## Pengujian & Verifikasi

```bash
npm test --prefix services/culture-api
npm run typecheck --prefix services/culture-api
npm run lint --prefix services/culture-api
npm test --prefix services/journey-api
npm run typecheck --prefix apps/mobile
npm test --prefix apps/mobile
```

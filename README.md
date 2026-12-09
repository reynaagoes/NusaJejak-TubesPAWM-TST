# NusaJejak | Culture Exchange dan Rangkai Jejak

NusaJejak membantu pengguna menjelajahi destinasi budaya Indonesia, menemukan kegiatan terkait, dan mendaftar sebagai peserta. Repositori ini memuat dua aplikasi untuk tugas **Teknologi Sistem Terintegrasi (TST)** dan **Pengembangan Aplikasi Web & Mobile (PAWM)**.

| Bagian | Implementasi |
| --- | --- |
| **TST · Culture Exchange API** | REST API untuk katalog destinasi, kegiatan budaya, dan pendaftaran peserta. Candidate lokal juga mendukung pembuatan akun dan pemulihan sesi melalui SQLite. |
| **PAWM · Expo Mobile** | Beranda, Jelajahi, Kegiatan, dan Profil menggunakan Expo Router Tabs. Detail, pendaftaran, Rangkai Jejak dan autentikasi menggunakan Stack. Aplikasi memanggil kedua layanan melalui `ApiService.js`. |
| **TST · Journey API** | Menggabungkan konteks destinasi dengan persinggahan tenang di Bali dari Senandika Sunyi dan panduan tahap belajar keluarga dari NEX LangkahBelajar. Dijalankan di luar STB. |

Tim TST × PAWM ITB 2026. Identitas lengkap kedua anggota dan URL video menunggu data penyerahan tim. Lihat [arsitektur dan DDD](documentation/ARCHITECTURE.md), [kontrak mitra](documentation/PARTNERS.md), [operasi dan rilis](documentation/DEPLOYMENT.md), serta [storyboard demo](documentation/DEMO.md).

Katalog publik berisi data contoh. Gunakan data peserta sintetis dengan API lokal saat menguji pendaftaran.

## Tech stack

| Lapisan | Teknologi |
| --- | --- |
| Culture API | Node.js 24.13+, TypeScript, Express 5, Zod, SQLite bawaan Node melalui `node:sqlite` |
| Expo Mobile | Expo SDK 58, React Native 0.88, React 19.3, TypeScript, Expo Router 58, React Native Web |
| Pengujian dan kualitas | Node test runner, TypeScript, ESLint. Verifikasi alur Web menggunakan Playwright dan Edge |
| Deployment | Dockerfile berbasis `node:24-bookworm-slim`, Docker Compose v2, dan template Cloudflare Tunnel |

## Struktur repositori

```text
NusaJejak-Tugas2/
├── README.md
├── .env.example
├── apps/
│   └── mobile/
│       ├── app/                 # Layar dan navigasi Expo Router
│       └── src/                 # ApiService.js, adapter mitra, sesi, dan komponen
├── services/
│   └── culture-api/
│       ├── src/                 # Express, validasi, katalog, dan SQLite
│       ├── test/                # Tes unit dan HTTP
│       └── Dockerfile
└── deploy/
    └── stb/
        ├── docker-compose.yml
        └── cloudflared.example.yml
```

## Instalasi dan setup

Gunakan **Node.js 24.13 atau lebih baru** dengan npm. Dari root repositori jalankan:

```powershell
npm.cmd ci --prefix services/culture-api
npm.cmd ci --prefix services/journey-api
npm.cmd ci --prefix apps/mobile
```

Contoh lokal di bawah memakai PowerShell, API di port **39020**, dan Expo Web di port **8096**. Jalankan API dan Expo di terminal terpisah. Docker dan Expo Go diperlukan hanya untuk alur deployment dan uji HP masing-masing.

### Menjalankan Culture API

Dari root repositori, jalankan di terminal pertama:

```powershell
Set-Location services/culture-api
$env:PORT = '39020'
$env:HOST = '127.0.0.1'
$env:WEB_ORIGIN = 'http://localhost:8096'
$env:DEMO_EMAIL = 'demo@example.test'
$env:DEMO_PASSWORD = 'test-only-pass'
npm.cmd run dev
```

Di terminal lain, periksa kesiapan dan katalog:

```powershell
Invoke-RestMethod 'http://127.0.0.1:39020/ready'
Invoke-RestMethod 'http://127.0.0.1:39020/api/events'
```

`/ready` mengembalikan `{"status":"ready"}` jika SQLite dapat diakses. Secara default pendaftaran tersimpan di `services/culture-api/data/culture.sqlite`. Gunakan database demo terpisah jika ingin mengulang alur dengan akun dan kegiatan yang sama.

### Menjalankan Expo Mobile

Secara default aplikasi menggunakan `https://nusajejak.stei.site`. Untuk melihat katalog publik di Expo Web, jalankan `npm.cmd run web` dari `apps/mobile` dan buka `http://localhost:8081`. Gunakan override lokal di bawah untuk menguji pembuatan akun dan sesi persisten sebelum image candidate dirilis.

**Expo Web.** Dari root repositori, jalankan di terminal kedua:

```powershell
Set-Location apps/mobile
$env:EXPO_PUBLIC_CULTURE_API_URL = 'http://127.0.0.1:39020/api'
npm.cmd run web -- --port 8096
```

Buka [Expo Web di localhost:8096](http://localhost:8096). Buka **Profil → Daftar**, buat akun sintetis, lalu masuk. Muat ulang untuk memeriksa pemulihan sesi. Untuk menguji akun demo, gunakan kredensial lokal dari langkah API. Pilih **Kegiatan → Lokakarya Tari Bali → Daftar kegiatan** dan kirim data sintetis untuk memeriksa perubahan kuota.

**HP Android melalui Expo Go.**

1. Pasang [Expo Go untuk SDK 58 di Android](https://expo.dev/go?device=true&platform=android&sdkVersion=58) dan sambungkan HP serta komputer ke Wi-Fi yang sama.
2. Jalankan kembali Culture API dengan `$env:HOST = '0.0.0.0'`. Temukan IPv4 adaptor Wi-Fi komputer dengan `ipconfig` dan buka `http://<IPv4-komputer>:39020/ready` dari browser HP. Izinkan akses jaringan privat di firewall Windows bila diperlukan.
3. Dari `apps/mobile`, ganti placeholder dengan IPv4 komputer, jalankan Expo, dan pindai QR melalui Expo Go.

```powershell
$env:EXPO_PUBLIC_CULTURE_API_URL = 'http://<IPv4-komputer>:39020/api'
npm.cmd start -- --go --lan
```

Untuk Android Emulator gunakan `http://10.0.2.2:39020/api`. Jika origin HTTPS sudah diverifikasi, gunakan URL HTTPS yang berakhiran `/api` dan mulai ulang Metro. Bundel Android sudah berhasil diekspor. Langkah menjalankan aplikasi di HP atau emulator masih perlu diverifikasi. Di HP, cek katalog dan detail, coba login tidak valid, masuk dengan akun demo, lalu pastikan pendaftaran sintetis mengubah kuota. Matikan jaringan sementara untuk memeriksa pesan error dan opsi Coba lagi.

**iPhone melalui Expo Go.** Pasang Expo Go yang mendukung SDK 58 dan sambungkan iPhone serta komputer ke Wi-Fi yang sama. Ikuti langkah LAN di atas untuk memulai Culture API dengan `HOST=0.0.0.0`. Pastikan Safari di iPhone dapat membuka `http://<IPv4-komputer>:39020/ready`.

Jalankan dari `apps/mobile`, lalu pindai QR dengan Kamera iPhone. Gunakan akun Expo yang sama di Expo CLI dan Expo Go.

```powershell
npx.cmd expo login
$env:EXPO_PUBLIC_CULTURE_API_URL = 'http://<IPv4-komputer>:39020/api'
npx.cmd expo start --go --lan --clear
```

Lihat [panduan login Expo Go untuk iOS](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/).

## Endpoint Culture API

Dokumentasi Swagger di [hostname registri](https://nusajejak.stei.site/api/docs/) dan pada `http://127.0.0.1:39020/api/docs/` untuk kandidat lokal. Spesifikasi JSON tersedia di `/api/openapi.json`. Probe publik 3 Desember 2026 menghasilkan HTTP 530 Cloudflare untuk API dan docs.

Base URL pada contoh lokal adalah `http://127.0.0.1:39020`.

| Method | Endpoint | Akses dan hasil |
| --- | --- | --- |
| GET | `/health`, `/api/health` | Publik. Status proses |
| GET | `/ready`, `/api/ready` | Publik. Kesiapan penyimpanan |
| GET | `/api/events` | Publik. Daftar kegiatan terbit. Filter opsional `destinationId` dan `upcoming` |
| GET | `/api/events/:id` | Publik. Detail kegiatan, destinasi, kuota, dan ketersediaan pendaftaran |
| GET | `/api/destinations` | Publik. Daftar destinasi |
| GET | `/api/destinations/:id` | Publik. Detail berdasarkan ID atau slug, dengan kegiatan terkait |
| POST | `/api/auth/register` | Membuat akun dan mengembalikan profil publik pada candidate lokal |
| POST | `/api/auth/login` | Mengembalikan token sesi untuk akun atau demo |
| GET, DELETE | `/api/auth/session` | Memulihkan profil atau mencabut sesi pada candidate lokal |
| POST | `/api/events/:id/register` | Memerlukan Bearer token. Mengembalikan konfirmasi pendaftaran |

Request POST memakai `Content-Type: application/json`. Token berlaku satu jam. Respons error memuat `error` dan `code`, dengan `fields` pada error validasi pendaftaran. Untuk pendaftaran kegiatan, kirim Bearer token dan JSON berisi `fullName`, `email`, `phone`, `participants` (1–10), dan `agree` bernilai `true`. `note` opsional.

## Variabel lingkungan

Atur konfigurasi API melalui environment shell atau `services/culture-api/.env`, dan konfigurasi Expo melalui shell atau `apps/mobile/.env.local`. Untuk Compose, salin [template di root](.env.example) ke `.env` dan gunakan `--env-file .env`. Simpan kredensial hanya di konfigurasi server atau deployment privat. Nilai `EXPO_PUBLIC_*` dapat dibaca dari bundel aplikasi.

| Variabel | Dipakai oleh | Default atau contoh |
| --- | --- | --- |
| `HOST` | API lokal | `127.0.0.1`. Gunakan `0.0.0.0` untuk uji LAN |
| `PORT` | API lokal | `3000`. Panduan ini memakai `39020` |
| `DATABASE_PATH` | API | `./data/culture.sqlite` secara lokal. Image memakai `/data/culture.sqlite` |
| `NODE_ENV` | API | Image menetapkan `production`, yang mewajibkan database berbasis file |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | API dan Compose | Kosong secara default. Isi keduanya untuk mengaktifkan login demo |
| `WEB_ORIGIN` | API dan Compose | `http://localhost:8081`. Set ke `http://localhost:8096` untuk panduan Web ini |
| `EXPO_PUBLIC_CULTURE_API_URL` | Expo | Override opsional. Default `https://nusajejak.stei.site`. Origin atau URL lama dengan akhiran `/api` diterima. Contoh lokal `http://127.0.0.1:39020` |
| `EXPO_PUBLIC_JOURNEY_API_URL` | Expo | Opsional untuk katalog dasar. Isi `http://127.0.0.1:39021` untuk demo Web. Rilis memakai origin HTTPS Journey API |
| `CULTURE_API_URL` | Journey API | Origin Culture API. Default `https://nusajejak.stei.site`. Pakai loopback pada demo |
| `SENANDIKA_API_URL`, `SENANDIKA_API_KEY` | Journey API | Origin `https://senandika-sunyi.stei.site`. Tanpa key memakai rute baca publik `/api/destinations`; dengan key memakai `/api/partner/destinations` |
| `NEX_API_URL`, `NEX_API_KEY` | Journey API | Origin `https://nex.stei.site`. Memerlukan `X-API-Key` berskup `skills:read` untuk `/api/partner/skills` |
| `CULTURE_API_HOST_PORT` | Compose | `3000`, dipublikasikan pada loopback host |
| `CULTURE_API_CPUS` | Compose | `0.50` |
| `CULTURE_API_MEMORY` | Compose | `128m` |

## Docker dan deployment STB

Konfigurasi Compose menyediakan volume `culture-data`, batas CPU dan memori, kebijakan restart `unless-stopped`, serta health check `/ready`. Port API hanya diikat ke loopback host. Basis data berada di volume container.

Prosedur berikut untuk instalasi baru. Rollout pada STB aktif membutuhkan persetujuan dan backup SQLite yang konsisten. Pemeriksaan YAML dan manifest image berhasil, termasuk ketersediaan `linux/arm64/v8`. Build dan runtime image candidate pada perangkat masih **BLOCKED**. Batas 0.50 CPU dan 128 MiB merupakan nilai awal. Ukur penggunaan dengan docker stats dan periksa restart/OOM pada STB sebelum menetapkan batas akhir.

1. Periksa arsitektur STB dengan `uname -m` dan cocokkan dengan hasil `docker buildx imagetools inspect node:24-bookworm-slim`.
2. Dari root repositori di host dengan Docker dan Compose v2, siapkan `.env` dari template dan isi kredensial demo privat. Jalankan:

```sh
docker compose --env-file .env -f deploy/stb/docker-compose.yml config --quiet
docker compose --env-file .env -f deploy/stb/docker-compose.yml up -d --build
docker compose --env-file .env -f deploy/stb/docker-compose.yml ps
curl --fail http://127.0.0.1:3000/ready
```

3. Untuk instalasi baru, gunakan [template Cloudflare Tunnel](deploy/stb/cloudflared.example.yml) dan arahkan origin ke port loopback yang dipakai Compose. Untuk deployment aktif, ikuti [preflight dan rollback](documentation/DEPLOYMENT.md). Cloudflare mengembalikan HTTP 530 dengan kode 1033 pada pemeriksaan terbaru.

## Pengujian

Jalankan dari root repositori setelah instalasi:

```powershell
npm.cmd test --prefix services/culture-api
npm.cmd test --prefix services/journey-api
npm.cmd run typecheck --prefix services/culture-api
npm.cmd run lint --prefix services/culture-api
npm.cmd run typecheck --prefix apps/mobile
npm.cmd run lint --prefix apps/mobile
npm.cmd test --prefix apps/mobile
```

Suite mencakup validasi katalog, kuota, duplikasi, persistensi SQLite, pembuatan akun, kedaluwarsa sesi, dan pencabutan token. Tes mobile memeriksa komposisi URL, HTTP error, timeout, dan adapter mitra dengan fixture lokal.

## Status milestone dan fitur

| Milestone atau fitur | Status |
| --- | --- |
| Milestone 0 · Setup repositori dan audit reuse | **PASS** lokal |
| Milestone 1 · Culture API dan fondasi lima layar Expo | **PASS** lokal |
| Milestone 2 · Hardening API, persistensi, dan validasi Expo Web | **PASS** lokal |
| Milestone 2 · Persiapan Android | **PASS** ekspor bundel. Runtime HP atau emulator **BLOCKED** |
| Deployment publik | **FAIL** HTTP 530 pada 3 Desember 2026. Image kandidat masih menunggu preflight dan persetujuan rollout |
| Milestone 3 · Regresi lokal, kompatibilitas SDK, dan fixture adapter | **PASS** |
| Sinkronisasi GitHub | Remote terverifikasi. Perubahan candidate masih lokal |
| Integrasi SET H dengan Senandika Sunyi dan NEX LangkahBelajar | **PASS** kontrak dan adaptasi lokal. Senandika Sunyi live HTTP 200; NEX siap terhubung begitu `NEX_API_KEY` dipasang. Hosting Journey API publik tertunda |

Untuk build Android bertanda tangan, hubungkan proyek ke akun tim EAS dan jalankan `npx eas-cli build --platform android --profile preview` dari `apps/mobile` setelah kredensial signing tersedia. Profil ini menghasilkan APK dan menggunakan origin produksi. Hasil ekspor bundel Android belum bisa diinstal sebagai APK.

## Integrasi API kelompok lain

Dari `services/journey-api` atur `CULTURE_API_URL=http://127.0.0.1:39020`, `WEB_ORIGIN=http://localhost:8096`, serta opsional `SENANDIKA_API_KEY` dan `NEX_API_KEY` di PowerShell, lalu jalankan `npm.cmd start`. Pada terminal Expo atur `EXPO_PUBLIC_JOURNEY_API_URL=http://127.0.0.1:39021` sebelum menjalankan Metro. Buka **Beranda → Rencanakan kunjungan → Ubud**. Untuk menjalankan tiga proses dari awal, ikuti [README Tugas 3](README.txt). Template [Compose Journey](deploy/journey/docker-compose.yml) untuk VM atau host selain STB.

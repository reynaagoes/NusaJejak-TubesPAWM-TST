# NusaJejak Tugas 2

NusaJejak membantu pengguna menjelajahi destinasi budaya Indonesia, menemukan kegiatan terkait, dan mendaftar sebagai peserta. Repositori ini memuat dua aplikasi untuk tugas **Teknologi Sistem Terintegrasi (TST)** dan **Pengembangan Aplikasi Web & Mobile (PAWM)**.

| Bagian | Implementasi |
| --- | --- |
| **TST · Culture Exchange API** | REST API untuk katalog destinasi, kegiatan budaya, login demo, dan pendaftaran peserta. SQLite menyimpan pendaftaran dan transaksi melindungi kuota serta mencegah pendaftaran ganda. |
| **PAWM · Expo Mobile** | Aplikasi dengan lima layar: Beranda, Jelajah, Kegiatan, Detail Destinasi, dan Login. Expo Router menyediakan navigasi Stack dan Tabs. Aplikasi memanggil Culture API melalui `ApiService.js`. |

Katalog berisi data contoh. Gunakan data peserta sintetis saat mencoba alur pendaftaran. Bagian yang terverifikasi mencakup API lokal dan alur lengkap di Expo Web. Runtime Android, deployment STB, akses Cloudflare, dan integrasi nyata dengan kedua API mitra masih **BLOCKED**.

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
├── deploy/
│   └── stb/
│       ├── docker-compose.yml
│       └── cloudflared.example.yml
└── docs/
    ├── ARCHITECTURE.md
    ├── API_CONTRACT.md
    ├── EXTERNAL_API_CONTRACTS.md
    ├── DEVELOPMENT_STATUS.md
    ├── TUGAS2_REQUIREMENTS.md
    ├── REUSE_AUDIT.md
    └── README.pdf               # Draft dokumen pengumpulan TST
```

## Instalasi dan setup

Gunakan **Node.js 24.13 atau lebih baru** dengan npm. Dari root repositori jalankan:

```powershell
npm.cmd ci --prefix services/culture-api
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

**Expo Web.** Dari root repositori, jalankan di terminal kedua:

```powershell
Set-Location apps/mobile
$env:EXPO_PUBLIC_CULTURE_API_URL = 'http://127.0.0.1:39020/api'
npm.cmd run web -- --port 8096
```

Buka [Expo Web di localhost:8096](http://localhost:8096). Pilih **Jelajah → Ubud**, lalu **Kegiatan → Daftar** dan masuk memakai akun demo dari langkah API. Kirim data sintetis dan periksa konfirmasi serta perubahan kuota.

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

Base URL pada contoh lokal adalah `http://127.0.0.1:39020`.

| Method | Endpoint | Akses dan hasil |
| --- | --- | --- |
| GET | `/health` | Publik. Status proses |
| GET | `/ready` | Publik. Kesiapan penyimpanan |
| GET | `/api/events` | Publik. Daftar kegiatan terbit. Filter opsional `destinationId` dan `upcoming` |
| GET | `/api/events/:id` | Publik. Detail kegiatan, destinasi, kuota, dan ketersediaan pendaftaran |
| GET | `/api/destinations` | Publik. Daftar destinasi |
| GET | `/api/destinations/:id` | Publik. Detail berdasarkan ID atau slug, dengan kegiatan terkait |
| POST | `/api/auth/login` | Menerima email dan kata sandi demo. Mengembalikan token sesi |
| POST | `/api/events/:id/register` | Memerlukan Bearer token. Mengembalikan konfirmasi pendaftaran |

Request POST memakai `Content-Type: application/json`. Token demo berlaku satu jam. Respons error memuat `error` dan `code`, dengan `fields` pada error validasi pendaftaran. Lihat contoh login, payload pendaftaran, dan daftar kode status di [Kontrak Culture API](docs/API_CONTRACT.md).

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
| `EXPO_PUBLIC_CULTURE_API_URL` | Expo | Base URL Culture API dengan akhiran `/api`. Contoh Web `http://127.0.0.1:39020/api` |
| `EXPO_PUBLIC_GROUP_1_API_URL` | Expo | Kosong sampai URL Kelompok 1 dikonfirmasi |
| `EXPO_PUBLIC_GROUP_2_API_URL` | Expo | Kosong sampai URL Kelompok 2 dikonfirmasi |
| `CULTURE_API_HOST_PORT` | Compose | `3000`, dipublikasikan pada loopback host |
| `CULTURE_API_CPUS` | Compose | `0.50` |
| `CULTURE_API_MEMORY` | Compose | `128m` |

## Docker dan deployment STB

Konfigurasi Compose menyediakan volume `culture-data`, batas CPU dan memori, kebijakan restart `unless-stopped`, serta health check `/ready`. Port API hanya diikat ke loopback host. Basis data berada di volume container.

Prosedur berikut disiapkan untuk host STB. Pemeriksaan YAML dan manifest image berhasil, termasuk ketersediaan `linux/arm64/v8`. Build dan runtime container pada perangkat masih **BLOCKED**. Batas 0.50 CPU dan 128 MiB merupakan nilai awal. Ukur penggunaan dengan docker stats dan periksa restart/OOM pada STB sebelum menetapkan batas akhir.

1. Periksa arsitektur STB dengan `uname -m` dan cocokkan dengan hasil `docker buildx imagetools inspect node:24-bookworm-slim`.
2. Dari root repositori di host dengan Docker dan Compose v2, siapkan `.env` dari template dan isi kredensial demo privat. Jalankan:

```sh
docker compose --env-file .env -f deploy/stb/docker-compose.yml config --quiet
docker compose --env-file .env -f deploy/stb/docker-compose.yml up -d --build
docker compose --env-file .env -f deploy/stb/docker-compose.yml ps
curl --fail http://127.0.0.1:3000/ready
```

3. Setelah akses STB dan domain mata kuliah tersedia, sesuaikan [template Cloudflare Tunnel](deploy/stb/cloudflared.example.yml). Arahkan origin ke port loopback yang dipakai Compose, lalu verifikasi `/health`, `/ready`, dan `/api/events` melalui HTTPS. Status tunnel dan domain masih **BLOCKED**. Prosedur DNS dan tunnel ada di [Arsitektur](docs/ARCHITECTURE.md#docker-dan-cloudflare-tunnel).

## Pengujian

Jalankan dari root repositori setelah instalasi:

```powershell
npm.cmd test --prefix services/culture-api
npm.cmd run typecheck --prefix services/culture-api
npm.cmd run lint --prefix services/culture-api
npm.cmd run typecheck --prefix apps/mobile
npm.cmd run lint --prefix apps/mobile
npm.cmd test --prefix apps/mobile
```

Verifikasi Milestone 3 kembali mencatat **12 tes unit dan HTTP lulus**. Pemeriksaan juga mencakup SQLite persisten, penolakan database in-memory pada mode produksi, lima layar Expo Web, validasi login, kondisi loading dan kosong, kegagalan jaringan dan pemulihan, serta pendaftaran yang memperbarui sisa kuota dari 12 menjadi 10. Satu tes tambahan memverifikasi kedua adapter mitra dengan fixture HTTP lokal. Rincian tersedia di [Hasil verifikasi](docs/DEVELOPMENT_STATUS.md).

## Status milestone dan fitur

| Milestone atau fitur | Status |
| --- | --- |
| Milestone 0 · Setup repositori dan audit reuse | **PASS** lokal |
| Milestone 1 · Culture API dan fondasi lima layar Expo | **PASS** lokal |
| Milestone 2 · Hardening API, persistensi, dan validasi Expo Web | **PASS** lokal |
| Milestone 2 · Persiapan Android | **PASS** ekspor bundel. Runtime HP atau emulator **BLOCKED** |
| Milestone 2 · Docker dan Cloudflare | **PASS** pemeriksaan statis. Build dan runtime Docker, STB, tunnel, serta domain publik **BLOCKED** |
| Milestone 3 · Regresi lokal, kompatibilitas SDK, dan fixture adapter | **PASS** |
| Milestone 3 · Sinkronisasi GitHub | **BLOCKED** sampai URL HTTPS repositori tujuan diterima |
| Integrasi nyata dengan API Kelompok 1 dan 2 | **BLOCKED** sampai kontrak dan endpoint diterima |

Lihat [checklist deliverable TST dan PAWM](docs/TUGAS2_REQUIREMENTS.md) dan [audit reuse](docs/REUSE_AUDIT.md). [README.pdf](docs/README.pdf) tersedia sebagai draft dokumen pengumpulan TST.

## Integrasi API kelompok lain

Culture API sudah terintegrasi dengan katalog, login, dan pendaftaran pada Expo Web. Dua adapter mitra disiapkan secara independen di [`partnerApis.ts`](apps/mobile/src/partnerApis.ts).

| Mitra | Adapter | Konfigurasi |
| --- | --- | --- |
| Kelompok 1 | `groupOneApi` | `EXPO_PUBLIC_GROUP_1_API_URL` |
| Kelompok 2 | `groupTwoApi` | `EXPO_PUBLIC_GROUP_2_API_URL` |

Kedua integrasi berstatus **BLOCKED**. Masing-masing kelompok perlu mengirim base URL, endpoint dan method, kebutuhan autentikasi serta CORS, skema respons, dan contoh data uji. Setelah kontrak diterima, isi URL masing-masing dan gunakan path serta decoder dari kontrak. Uji respons sukses, kosong, dan error pada Web serta perangkat. Adapter saat ini menyediakan pembacaan JSON melalui GET. [Template kontrak kedua kelompok](docs/EXTERNAL_API_CONTRACTS.md)

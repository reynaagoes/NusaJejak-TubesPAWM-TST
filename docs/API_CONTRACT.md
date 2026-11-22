# Kontrak API Culture Exchange

Base URL lokal `http://127.0.0.1:39020`. Endpoint mengirim JSON. Katalog dan probe tersedia tanpa token. Data katalog yang memiliki `isSample: true` adalah contoh.

| Method dan path | Respons sukses |
| --- | --- |
| GET /health | 200 dengan status ok |
| GET /ready | 200 dengan status ready |
| GET /api/events | 200 dengan items berisi kegiatan terbit. Filter opsional destinationId dan upcoming=true atau false |
| GET /api/events/:id | 200 dengan detail kegiatan, destinasi, kuota dan ketersediaan |
| GET /api/destinations | 200 dengan items berisi destinasi |
| GET /api/destinations/:id | 200 dengan detail destinasi dan kegiatan terbit terkait. Terima ID atau slug |
| POST /api/auth/login | 200 dengan token dan email akun demo |
| POST /api/events/:id/register | 201 dengan id, eventId, participants, createdAt dan status CONFIRMED |

Pendaftaran memerlukan header Authorization dengan Bearer token. Body memerlukan fullName, email, phone (nomor seluler Indonesia), participants (1–10) dan agree (true). Note opsional hingga 500 karakter. Pada aktivitas terbit, event harus belum mulai dan pendaftaran harus muat dalam kuota. Satu akun dapat mendaftar sekali untuk setiap kegiatan.

Body POST memakai Content-Type application/json dan dibatasi 16 KiB. Token sesi demo berlaku satu jam. Bentuk error adalah `{ "error": "Pesan", "code": "KODE_STABIL" }`. Validasi pendaftaran dapat menambahkan `fields` dengan array pesan per field. Kode HTTP dan aplikasi:

| HTTP | Code |
| --- | --- |
| 400 | INVALID_LOGIN, INVALID_FILTER, INVALID_REGISTRATION, INVALID_JSON |
| 401 | INVALID_CREDENTIALS, SESSION_REQUIRED |
| 404 | EVENT_NOT_FOUND, DESTINATION_NOT_FOUND, ROUTE_NOT_FOUND |
| 409 | REGISTRATION_CONFLICT |
| 413 | PAYLOAD_TOO_LARGE |
| 415 | UNSUPPORTED_MEDIA_TYPE |
| 429 | SESSION_LIMIT |
| 500 | INTERNAL_ERROR |
| 503 | NOT_READY, LOGIN_UNAVAILABLE, STORAGE_BUSY |

Respons STORAGE_BUSY menyertakan Retry-After dalam detik. Contoh autentikasi menggunakan akun lokal dari README. Untuk deployment, gunakan hostname HTTPS mata kuliah setelah tunnel diverifikasi.

```powershell
$api = 'http://127.0.0.1:39020'
Invoke-RestMethod "$api/ready"
Invoke-RestMethod "$api/api/events?destinationId=ubud&upcoming=true"
$login = Invoke-RestMethod "$api/api/auth/login" -Method Post -ContentType 'application/json' -Body (@{
  email='demo@example.test'
  password='test-only-pass'
} | ConvertTo-Json)
Invoke-RestMethod "$api/api/events/demo-tari/register" -Method Post -ContentType 'application/json' -Headers @{
  Authorization="Bearer $($login.token)"
} -Body (@{
  fullName='Peserta Demo'
  email='demo@example.test'
  phone='081234567890'
  participants=2
  agree=$true
} | ConvertTo-Json)
```

## Verifikasi Milestone 3

Suite API lokal mencatat 12 hasil lulus, termasuk readiness, validasi login dan pendaftaran, error JSON, pendaftaran bersamaan dan kuota. Expo Web juga memakai endpoint ini untuk membuka katalog, masuk, dan mendaftarkan dua peserta. Konfirmasi tetap terbaca dari SQLite setelah proses server produksi dihentikan. Endpoint publik melalui STB dan Cloudflare masih menunggu deployment.

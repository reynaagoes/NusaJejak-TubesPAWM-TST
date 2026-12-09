NUSAJEJAK | RANGKAI JEJAK (SET H)
TST x PAWM 2026 | Tugas 3

Layanan gabungan
Rangkai Jejak mengawali rencana kunjungan dari destinasi yang dikelola
Culture API NusaJejak. Senandika Sunyi menambahkan kurasi persinggahan tenang
dan catatan lapangan di Bali. NEX (LangkahBelajar) menambahkan panduan tahap
belajar keluarga di destinasi berdasarkan taksonomi keterampilan anak.
Di Ubud (dan destinasi Bali lainnya), aplikasi menampilkan persinggahan
Senandika Sunyi terdekat (mis. Rumah Tenun Tegal sekitar 1,67 km dari Ubud)
beserta biaya, akses, etika, tanggal cek lapangan, serta panduan aktivitas
keluarga NEX yang disesuaikan dengan kategori dan etika destinasi.

Arsitektur
Expo Router -> Culture API (/api/destinations/{id}) untuk rincian budaya.
Expo Router -> Journey API (/api/journeys/{id}) untuk rencana gabungan.
Journey API -> Culture API untuk lokasi resmi -> Senandika Sunyi + NEX.
Journey API bersifat stateless di luar STB. STB hanya menjalankan Culture
API dengan SQLite. Kunci mitra X-API-Key hanya disimpan di sisi server
Journey API dan tidak pernah dikirim ke bundel aplikasi atau klien publik.

Kontrak mitra SET H
Senandika Sunyi (K02 · Curated Bali Destinations & Visitor Feedback)
  Docs: https://senandika-sunyi.stei.site/api/docs
  OpenAPI: https://senandika-sunyi.stei.site/api/openapi.json
  GET https://senandika-sunyi.stei.site/api/partner/destinations?limit=50
    (dengan header X-API-Key dari SENANDIKA_API_KEY), atau fallback publik
  GET https://senandika-sunyi.stei.site/api/destinations?limit=50
    saat SENANDIKA_API_KEY belum diatur.
  Respons: daftar destinasi dengan slug, title, category, latitude, longitude,
  review, cost, access, etiquette, checked_on, rating_average, rating_count.
  Cakupan: khusus destinasi di Provinsi Bali (non-Bali -> no_coverage).

NEX · LangkahBelajar (K02 · Family Guided Learning)
  Docs: https://nex.stei.site/api/docs
  OpenAPI: https://nex.stei.site/api/openapi.json
  GET https://nex.stei.site/api/partner/skills
  Otorisasi: header X-API-Key (skup skills:read) dari NEX_API_KEY.
  Respons: skills[] berisi code (READING, WRITING, COUNTING, INSTRUCTIONS,
  ENGAGEMENT, ROUTINE) dan maxLevel (1..10), tanpa mengekspos data anak.
  Saat NEX_API_KEY belum diatur, Journey API menandai sumber unavailable
  secara jujur sementara fitur inti dan mitra lain tetap berjalan.

NusaJejak memvalidasi skema respons, menerapkan fallback koordinat Ubud
bila katalog lama belum memuat koordinat, menghitung jarak Haversine dalam
jangkauan 35 km di Bali, serta memetakan keterampilan NEX menjadi panduan
kunjungan keluarga yang kontekstual terhadap kategori, etika, dan narasi.
Cache sisi server: 60 detik katalog, 5 menit Senandika Sunyi, 10 menit NEX.
Timeout 3,5 detik per percobaan. Satu retry untuk HTTP 502/503/504. HTTP 401,
403, 429 dan respons cacat langsung diisolasi tanpa retry.

Demo lokal
1. Jalankan npm.cmd ci dalam services/culture-api, services/journey-api
   dan apps/mobile. Gunakan Node.js 24.13 atau lebih baru.
2. Di services/culture-api, set PORT=39020, DATABASE_PATH=:memory:,
   WEB_ORIGIN=http://localhost:8081, lalu npm.cmd start.
3. Di services/journey-api, set CULTURE_API_URL=http://127.0.0.1:39020
   (serta SENANDIKA_API_KEY dan NEX_API_KEY bila sudah tersedia),
   lalu npm.cmd start. Port default 39021.
4. Di apps/mobile, set EXPO_PUBLIC_CULTURE_API_URL=http://127.0.0.1:39020
   dan EXPO_PUBLIC_JOURNEY_API_URL=http://127.0.0.1:39021.
   Jalankan npm.cmd run web dan buka http://localhost:8081.
5. Beranda > Rencanakan kunjungan > Ubud.
   Periksa persinggahan Senandika Sunyi dan status/panduan NEX, lalu simpan.
6. Jalankan npm.cmd test --prefix services/journey-api dari root untuk
   mengulang pengujian kontrak, header X-API-Key, cache, dan kegagalan.

GitHub: https://github.com/reynaagoes/NusaJejak-TubesPAWM-TST

NUSAJEJAK | RANGKAI JEJAK
TST x PAWM 2026 | Tugas 3

Layanan gabungan
Rangkai Jejak mengawali rencana kunjungan dari destinasi yang dikelola
Culture API NusaJejak. LocalLoop menambahkan kegiatan komunitas satu kota.
ParkirIn menambahkan zona simulasi dalam radius 2 km dari titik awal.
Di Museum Konperensi Asia Afrika, aplikasi menampilkan arsip LocalLoop
Bandung dan zona ParkirIn yang sesuai dengan koordinat museum. Arsip dan
simulasi diberi label. Jarak parkir adalah jarak garis lurus dari museum.

Arsitektur
Expo Router -> Culture API (/api/destinations/{id}) untuk rincian budaya.
Expo Router -> Journey API (/api/journeys/{id}) untuk rencana gabungan.
Journey API -> Culture API untuk lokasi resmi -> LocalLoop + ParkirIn.
Journey API bersifat stateless di luar STB. STB hanya menjalankan Culture
API dengan SQLite. Journey API tidak mengirim token pengguna kepada mitra.

Kontrak mitra
LocalLoop (Tourism & Culture Exchange)
  Docs: https://localloop.stei.fun/api/docs
  GET https://localloop.stei.fun/api/events
  Query: location=<kota atau kabupaten>&event_format=in_person.
  Respons: items[].id, title, category, description, location, status,
  event_format, starts_at, ends_at. Akses publik tanpa key pada rute ini.
  Rute partner terpisah yang memerlukan key tidak digunakan.
  Batas numerik rute publik belum dikonfirmasi.

Sebatskuy (K02), ParkirIn (Smart City & Mobility)
  Docs: https://sebatskuy.stei.site/api/docs/
  GET https://sebatskuy.stei.site/api/public/availability
  Query: near=<lat>,<lng>&radiusKm=2.
  Respons: version=v1, source=ParkirIn, data[].zoneId, name, lat, lng,
  totalSlots, freeSlots, tariffPerHour, currency=IDR, updatedAt.
  Akses publik 30 permintaan/menit/IP. Key opsional tidak digunakan.

NusaJejak memvalidasi struktur respons, mencocokkan kota dan provinsi
secara konservatif, menghitung ulang jarak zona dan mengurutkan hasil.
Cache sisi server: 60 detik katalog, 5 menit LocalLoop, 30 detik ParkirIn.
Timeout 2 detik per percobaan. Satu retry untuk HTTP 502/503/504. HTTP 401,
429 dan respons cacat membuat sumber itu sementara tidak tersedia.
Katalog dan hasil mitra independen tetap dapat digunakan.
Pemilik layanan mengendalikan data sumber. Kontak resmi dan persetujuan
tertulis penggunaan data masih menunggu konfirmasi kedua kelompok.

Demo lokal
1. Jalankan npm.cmd ci dalam services/culture-api, services/journey-api
   dan apps/mobile. Gunakan Node.js 24.13 atau lebih baru.
2. Di services/culture-api, set PORT=39020, DATABASE_PATH=:memory:,
   WEB_ORIGIN=http://localhost:8081, lalu npm.cmd start.
3. Di services/journey-api, set CULTURE_API_URL=http://127.0.0.1:39020,
   lalu npm.cmd start. Port default 39021.
4. Di apps/mobile, set EXPO_PUBLIC_CULTURE_API_URL=http://127.0.0.1:39020
   dan EXPO_PUBLIC_JOURNEY_API_URL=http://127.0.0.1:39021.
   Jalankan npm.cmd run web dan buka http://localhost:8081.
5. Beranda > Rencanakan kunjungan > Museum Konperensi Asia Afrika.
   Periksa sumber LocalLoop dan ParkirIn, lalu simpan titik awal.
6. Jalankan npm.cmd test --prefix services/journey-api dari root untuk
   mengulang pengujian kontrak, cache, kegagalan, dan cakupan.

Verifikasi 3 Desember 2026
Kedua endpoint mitra memberi HTTP 200. GET /api/journeys/museum-kaa
menggabungkan satu arsip simulasi dan tiga zona parkir saat pengukuran.
Culture API produksi https://nusajejak.stei.site mengembalikan HTTP 530.
URL Journey API publik, rilis Android dan rekaman video masih tertunda.
GitHub: https://github.com/reynaagoes/NusaJejak-TubesPAWM-TST

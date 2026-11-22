# Audit reuse

Repositori NusaJejak sebelumnya ditemukan di profil aktif HP SPECTRE dan diakses sebagai sumber baca. Scaffold terpisah NusaJejak-TubesPAWM&TST menyediakan file aplikasi yang dipilih sebagai dasar repositori baru. Git baru diinisialisasi di NusaJejak-Tugas2.

| Sumber NusaJejak lama | Keputusan | Adaptasi pada Tugas 2 |
| --- | --- | --- |
| apps/api/src/contexts/culture/eventService.ts dan mappers.ts | Adaptasi domain | Katalog terbit, waktu penutupan, penjumlahan peserta, sisa kuota dan perlindungan pendaftaran ganda dalam domain.ts, app.ts serta store.ts. Transaksi SQLite menggantikan mekanisme PostgreSQL. |
| packages/shared/src/index.ts | Adaptasi skema | Nama, email, format nomor Indonesia, jumlah peserta 1–10, catatan dan persetujuan. Jumlah diterima sebagai angka integer atau string digit. |
| prisma/schema.prisma dan apps/api/src/contexts/culture/destinationService.ts | Adaptasi model | Pertahankan relasi destinasi, kegiatan dan pendaftaran, identitas slug, ringkasan, overview dan etika kunjungan. |
| prisma/schema.prisma dan apps/api/src/contexts/culture/mappers.ts (CulturalStory) | Dipertimbangkan | Ringkasan budaya berada di overview. Entitas narasi terpisah, penulis, media dan moderasi ditunda. |
| apps/api/src/routes/events.ts, destinations.ts, auth.ts | Adaptasi kontrak | Pertahankan bentuk rute katalog, detail dan pendaftaran. Login lokal memakai token sesi demo. Bentuk DTO disederhanakan dan tercatat di kontrak baru. |
| apps/api/src/services/authService.ts dan middleware/auth.ts | Adaptasi pola | Validasi login dan otorisasi pendaftaran. Penyimpanan pengguna, bcrypt dan cookie sistem lama dikecualikan dari akun demo milestone. |
| apps/api/tests/api/events.test.ts, destinations.test.ts dan auth.test.ts | Adaptasi skenario | Node test runner menguji akses publik, validasi, otorisasi, relasi, kuota serta pendaftaran bersamaan. |
| apps/web/src/app/globals.css dan layout.tsx | Reuse identitas | Terapkan palet navy, teal, cream dan terracotta di komponen native. |

Next.js, intro sinematik, animasi kepulauan, aset situs, kontribusi, favorit, dan integrasi eksternal lama dikecualikan. Metadata Git, dependensi terpasang, kredensial, dan basis data sumber dikecualikan dari salinan.

# Operasi, staging dan rilis

## Lingkungan

| Lingkungan | Culture API | Journey API | Data dan aplikasi |
| --- | --- | --- | --- |
| Development | Loopback port 39020 | Loopback port 39021 | SQLite sementara dan Expo Web port 8081 |
| Testing | HTTP/SQLite terisolasi | Fixture kontrak dan smoke GET live | Akun sintetis dan browser |
| Staging | Image kandidat pada host yang disetujui | Kontainer terpisah dengan Culture upstream staging | Volume dan konfigurasi terpisah. Host belum terverifikasi |
| Production | STB melalui HTTPS | VM/host di luar STB dengan HTTPS | Volume persisten Culture dan Android bertanda tangan. Rollout tertunda |

## Preflight di STB

Pengelola STB perlu masuk melalui jalur resmi, memastikan project Compose dan volume yang aktif, memeriksa arsitektur, ruang disk, OOM/restart, image ID, port internal, gateway dan status tunnel. Batas repo adalah 0.50 CPU dan 128 MiB. Bandingkan dengan nilai efektif pada kontainer. Urutkan probe dari `/ready` di kontainer, ke port loopback, ke gateway dengan hostname publik, lalu ke tunnel. HTTP 530 dan kode 1033 teramati pada 3 Desember 2026 untuk semua jalur yang diperiksa. Periksa status konektor di dashboard sebelum mengubah gateway. [Rujukan Cloudflare](https://developers.cloudflare.com/tunnel/troubleshooting/)

Ambil SQLite online backup dengan `DatabaseSync` read-only dan `backup()` dari `node:sqlite`. Simpan hasil dengan izin privat dan checksum. Verifikasi salinan dengan `PRAGMA integrity_check`. Uji kandidat pada salinan terisolasi dan bandingkan baris pendaftaran, akun dan sesi sebelum/sesudah restart. Tag image aktif untuk rollback dan simpan manifest serta backup di lokasi privat yang disetujui. Pastikan path dan ukuran volume tidak diambil dari dugaan.

Setelah backup, kompatibilitas, pengujian kandidat, batas sumber daya, dan rollback diverifikasi, minta persetujuan penggantian image. Gunakan Compose project dan volume aktif yang sama. Periksa 11 destinasi, dua kegiatan simulasi lama, `/api/docs/`, `/api/openapi.json`, `/api/health` dan `/api/ready`. Gunakan akun demo yang disetujui untuk verifikasi autentikasi. Jika gagal, gunakan tag image sebelumnya dengan volume yang masih sama. Pemulihan snapshot adalah operasi tersendiri dan memerlukan keputusan operator untuk melindungi transaksi setelah snapshot.

## Journey API di luar STB

Build `services/journey-api/Dockerfile` pada host VM/staging yang berizin memakai `deploy/journey/docker-compose.yml`. Publikasikan port internal 39021 melalui reverse proxy HTTPS. Atur `CULTURE_API_URL` ke origin Culture yang cocok dengan lingkungan, pasang `SENANDIKA_API_KEY` dan `NEX_API_KEY` di environment server, serta atur `WEB_ORIGIN` ke origin Expo Web jika digunakan. Verifikasi `/health` dan `/api/journeys/ubud`. Pastikan dua sumber SET H terbaca sesuai cakupan dan kunci mitra, lalu set `EXPO_PUBLIC_JOURNEY_API_URL` pada konfigurasi build. Parameter endpoint hanya menerima ID destinasi katalog. Pengujian kegagalan memakai fixture lokal.

## APK

Gunakan package ID `id.nusajejak.tugas2` dan profil EAS `preview` yang menghasilkan APK. Verifikasi kepemilikan proyek, signing dan kedua origin HTTPS. Untuk proyek tim yang sudah tersedia, hubungkan checkout dengan ID proyek yang dikonfirmasi melalui `npx eas-cli init --id <project-id>`. Set `EXPO_PUBLIC_JOURNEY_API_URL` di environment EAS preview. Dari `apps/mobile`, jalankan `npx eas-cli build --platform android --profile preview`. Ambil artefak bertanda tangan, gunakan nama `Aplikasi_Release.apk`, rekam fingerprint/checksum, pasang pada Android dan uji alur inti serta Rangkai Jejak. Ekspor bundel hanya membuktikan kompilasi. [Panduan APK EAS](https://docs.expo.dev/build-reference/apk/)

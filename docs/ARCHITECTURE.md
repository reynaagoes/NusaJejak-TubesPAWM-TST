# Arsitektur

Expo Router menyediakan Stack untuk login dan detail destinasi serta Tabs untuk Beranda, Jelajah, dan Kegiatan. ApiService.js memanggil Culture API melalui HTTP JSON dan memiliki batas waktu 10 detik. Dua adapter eksternal memiliki konfigurasi URL masing-masing dan membutuhkan path serta decoder dari kontrak mitra.

Express menyajikan katalog Culture Exchange berbasis TypeScript. SQLite menyimpan pendaftaran dan memakai WAL. Transaksi BEGIN IMMEDIATE menyatukan pembacaan kuota dan penulisan. Constraint unik membatasi satu pendaftaran per akun per kegiatan. Layanan dirancang untuk satu instance dengan volume lokal. Mode produksi mewajibkan jalur filesystem dan menolak mode memory dan URI SQLite.

Login memakai satu akun demo yang disediakan operator. Token Bearer acak berlaku satu jam dan hilang saat proses restart. Endpoint publik mengembalikan ringkasan kuota tanpa data kontak. Kesalahan HTTP memakai kode stabil dan pesan untuk UI. /health memeriksa proses dan /ready memeriksa akses ke penyimpanan.

## Docker dan Cloudflare Tunnel

Compose membangun image Node 24 Debian slim, menjalankan proses sebagai pengguna node, dan memasang named volume di /data. Batas awal 0.50 CPU dan 128 MiB dapat diubah berdasarkan pengukuran STB. Restart memakai unless-stopped dan health check memakai /ready. Origin API diterbitkan pada loopback host. File SQLite hanya tersedia di volume container.

Alur akses yang disiapkan adalah klien HTTPS → Cloudflare Tunnel → cloudflared di host STB → 127.0.0.1:3000 → container. Tunnel meneruskan path API langsung sehingga konfigurasi awal cukup dengan Express dan cloudflared.

Pada host STB, konfirmasi arsitektur dan jalankan Docker sesuai README. Setelah domain dan izin Cloudflare tersedia, buat tunnel lokal, salin deploy/stb/cloudflared.example.yml ke lokasi privat, isi UUID, hostname kursus dan path kredensial, lalu sesuaikan port bila perlu. Validasi ingress dan petakan DNS sesuai izin pengelola domain.

```sh
cloudflared tunnel --config /path/private/cloudflared.local.yml ingress validate
cloudflared tunnel route dns <TUNNEL_UUID> <COURSE_HOSTNAME>
cloudflared tunnel --config /path/private/cloudflared.local.yml run <TUNNEL_UUID>
curl --fail https://<COURSE_HOSTNAME>/health
curl --fail https://<COURSE_HOSTNAME>/ready
curl --fail https://<COURSE_HOSTNAME>/api/events
```

Detail dan sintaks tersedia di [dokumentasi Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/features/locally-managed-tunnels/create-local-tunnel/). Runtime Docker, arsitektur STB, DNS dan HTTPS memerlukan verifikasi di host tujuan.

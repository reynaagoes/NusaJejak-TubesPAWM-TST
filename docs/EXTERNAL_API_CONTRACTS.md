# Template kontrak API mitra

Kedua integrasi berstatus **BLOCKED** sampai tim mitra memberikan URL, kontrak, dan contoh respons. Gunakan variabel `EXPO_PUBLIC_*` hanya untuk data publik. Jika suatu layanan membutuhkan rahasia server, sepakati jalur akses server sebelum implementasi.

| Isian yang diperlukan | Kelompok 1 | Kelompok 2 |
| --- | --- | --- |
| Adapter Expo | groupOneApi | groupTwoApi |
| Variabel URL | EXPO_PUBLIC_GROUP_1_API_URL | EXPO_PUBLIC_GROUP_2_API_URL |
| Tim pemilik dan kontak | Menunggu | Menunggu |
| Base URL HTTPS dan lingkungan uji | Menunggu | Menunggu |
| Use case dan layar pemakai | Menunggu | Menunggu |
| Method, path, query dan header | Menunggu | Menunggu |
| Autentikasi, scope dan CORS | Menunggu | Menunggu |
| Skema respons, contoh sukses, kosong dan error | Menunggu | Menunggu |
| Pagination, timeout dan rate limit | Menunggu | Menunggu |
| Data uji, cara pengujian dan kriteria penerimaan | Menunggu | Menunggu |

Setelah kontrak diterima, isi URL di `apps/mobile/.env.local` atau lingkungan Metro. Gunakan masing-masing adapter dengan path GET dari dokumentasi mitra dan decoder runtime sesuai respons yang disepakati. Uji respons sukses, kosong, kegagalan dan CORS dari Expo Web, lalu ulangi skenario dari HP. Adapter saat ini mencakup pembacaan JSON dengan GET.

## Uji kompatibilitas adapter

Jalankan dari root repositori:

```powershell
npm.cmd test --prefix apps/mobile
```

Tes memakai dua base path dari satu server HTTP fixture lokal untuk memastikan adapter tetap independen. Kontrak fixture menggunakan request GET dengan path relatif yang diawali `/` dan respons JSON `{"items":[{"id":"fixture"}]}` atau `{"items":[]}`. Decoder fixture memeriksa array dan tipe ID. Tes mencakup URL belum diatur, bentuk data salah, JSON rusak, serta status HTTP dengan atau tanpa pesan error. Struktur fixture hanya menjadi contoh untuk pengujian adapter. Kontrak asli masing-masing kelompok akan menentukan path, field, autentikasi, dan decoder.

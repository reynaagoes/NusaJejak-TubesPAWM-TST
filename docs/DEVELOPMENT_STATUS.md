# Status pengembangan Milestone 3

| Pemeriksaan | Hasil | Bukti Milestone 3 |
| --- | --- | --- |
| Git lokal, README root, dan repositori lama | PASS | Branch lokal main, README.md ada di root dan tautan relatif diperiksa. Repositori NusaJejak lama tetap bersih pada HEAD 8b2745d0424c00891468c4535b0668c134aa1a96 |
| GitHub synchronization | BLOCKED | Commit Milestone 3 disimpan lokal. Push ditunda sesuai arahan pengguna. URL HTTPS, histori remote, dan verifikasi commit di GitHub masih tertunda |
| Kandidat file Git | PASS | 14 contoh ignore lulus. File kandidat dan index diperiksa untuk pola token umum, private key, kredensial dalam URL, dan artefak lokal |
| Culture API dan integrasi HTTP | PASS | 12 hasil tes lulus, sama dengan Milestone 2 |
| SQLite persisten | PASS | Tes dua koneksi dan pembukaan ulang lulus. Pendaftaran HTTP dari Expo tetap terbaca setelah server produksi dihentikan. Mode produksi menolak :memory: |
| TypeScript dan ESLint | PASS | API dan Expo lulus typecheck serta lint |
| Dependency check Expo | PASS | expo install --check melaporkan dependensi sesuai SDK. Introspeksi konfigurasi menghasilkan SDK 54 dan permission INTERNET. Tidak ada permission Android yang ditambahkan secara eksplisit di app.json |
| Expo Web dan integrasi API | PASS | Smoke test membuka lima layar, menguji Stack/Tabs, validasi login, loading, kosong, error dan retry. Pendaftaran dua peserta mengubah sisa kuota dari 12 ke 10 |
| Ekspor Android dan reachability API dari host LAN | PASS | Expo export Android selesai, /ready berhasil di IPv4 LAN saat diakses dari komputer host |
| Expo Go LAN dan Android runtime | BLOCKED | Perintah memulai Metro Expo Go dalam mode LAN ditolak oleh kebijakan eksekusi otomatis host. Belum ada HP atau emulator untuk konfirmasi koneksi dari perangkat dan runtime |
| Kontrak adapter mitra | PASS | Satu tes fixture HTTP lokal mencakup kedua adapter, URL terpisah, URL kosong, respons sukses/kosong, shape salah, JSON rusak, serta error HTTP |
| Integrasi API Kelompok 1 dan 2 | BLOCKED | Menunggu URL, kontrak, autentikasi bila diperlukan, dan contoh respons nyata |
| Docker, ARM dan tunnel statis | PASS | Compose, Dockerfile dan YAML tunnel diperiksa. Registry mengembalikan linux/arm64/v8 untuk node:24-bookworm-slim |
| Docker runtime, STB, dan Cloudflare | BLOCKED | Docker dan cloudflared tidak tersedia di host. Menunggu spesifikasi serta akses resmi STB, hostname dan konfigurasi DNS |

Hasil API, SQLite, Expo Web, dan ekspor Android konsisten dengan Milestone 2. Milestone 3 menambah pengujian fixture untuk dua adapter mitra dan pengecekan kompatibilitas dependensi Expo. Docker dan tunnel belum dijalankan.

## Batas sumber daya awal STB

Compose tetap memakai 0.50 CPU dan 128 MiB. Express satu proses dan SQLite tanpa layanan database tambahan membuat angka ini layak sebagai titik awal. Baseline penggunaan memori dan CPU pada STB belum diukur. Saat akses tersedia, amati docker stats, waktu respons, kesehatan container, restart/OOM, dan persistensi setelah restart selama beban katalog serta pendaftaran. Sesuaikan batas jika hasil pengukuran mengharuskan perubahan.

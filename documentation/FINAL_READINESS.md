# Kesiapan penyerahan NusaJejak

## Baseline dan prioritas

Baseline `af077ae`, branch `checkpoint/final-boss-v2-before`. Perubahan staged, unstaged, dan file untracked awal dicatat secara terpisah. Repo asli diperiksa read-only. Lembar tugas final dan laporan DDD yang diajukan tidak ditemukan pada sumber lokal yang diperiksa. Matriks mengikuti brief V2, catatan Tugas 2 yang tersedia, skema Prisma asli, serta pengujian kandidat.

| Prioritas | Pekerjaan | Hasil / dependensi |
| --- | --- | --- |
| P0 | HTTP Culture, Swagger, dua partner nyata, integrasi tahan kegagalan | PASS kandidat lokal. Host publik Culture memberi HTTP 530, kode Cloudflare 1033. |
| P0 | Rilis, backup dan laporan uji terverifikasi | Backup sintetis PASS. Akses STB/VM, host Journey, signing Android dan uji perangkat masih dibutuhkan. |
| P1 | Alur mobile, narasi, filter, bookmark, signup dan registrasi | PASS Expo Web, termasuk kuota yang diperbarui dan kode konfirmasi penerimaan. |
| P2 | Identitas visual, foto, aksesibilitas responsif | Palet dan tipografi asli dipertahankan. PASS batas layout 320 hingga 1100 px. Audit pembaca layar native tertunda. |
| P3 | Sinkronisasi bookmark dan kontribusi konten | Dicatat sebagai perluasan produk. Bookmark tetap persisten lokal. |

## Matriks persyaratan

| Persyaratan | Implementasi | Bukti dan status |
| --- | --- | --- |
| TST: kaji dua kelompok dan susun layanan baru | Senandika Sunyi dan NEX LangkahBelajar (SET H) di Journey API | PASS kontrak OpenAPI, adapter, dan isolasi kegagalan. Senandika live HTTP 200; NEX menunggu `NEX_API_KEY` (`skills:read`). |
| TST: arsitektur dan penggunaan | Diagram, `README.txt`, protokol pencocokan | PASS dokumen dan jalur akses lokal. |
| TST: lokasi layanan di luar STB | Compose Journey terpisah dan konfigurasi origin | BLOCKED. Host VM/HTTPS belum terverifikasi. |
| TST: URL repositori dan layanan | Origin GitHub diverifikasi. Culture hostname terdaftar. | Public Culture FAIL. Public Journey belum ada. |
| TST: video penjelasan dengan dua anggota | Storyboard dan naskah tersedia | BLOCKED. Kedua anggota perlu tampil dan merekam demo. |
| PAWM: React Native Expo, minimal empat layar, Stack + Tabs | Empat tab dan layar detail, Rangkai Jejak, formulir | TypeScript dan lint lulus pada checkpoint lokal. Laporan uji menyimpan hasil browser terbaru. |
| PAWM: login, formulir tervalidasi, state management | SessionProvider, SecureStore native, bookmark AsyncStorage, signup dan event form | PASS backend lokal. Perangkat native belum diuji. |
| PAWM: ApiService.js dan Culture API | API client, error handling dan abort | PASS tes URL dan HTTP. Katalog lokal berisi 11 destinasi. |
| PAWM: dua layanan eksternal dan fallback | Adapter Senandika Sunyi/NEX, validasi, TTL, isolasi | PASS suite tes Journey, fixture mitra SET H, dan Jest. |
| PAWM: loading, empty dan error | Komponen bersama dan status sumber | PASS fixture dan alur browser untuk pemulihan jaringan dan kegagalan mitra. |
| PAWM: Jest, tes fungsional dan integrasi | Tes mobile, Culture, Journey, laporan PDF | PASS suite otomatis. Artefak dan bukti publik dipisahkan menurut lingkungan. |
| PAWM: icon, splash, HTTPS | Aset brand, plugin splash, origin HTTPS bawaan dan profil APK | Konfigurasi ada. Publik Culture FAIL, verifikasi native tertunda. |
| PAWM: APK release bertanda tangan | Package dan profil APK EAS `preview` | BLOCKED. Checkout belum terhubung ke proyek EAS. |
| PAWM: README dan demo | README root, walkthrough dan storyboard | PASS dokumen lokal. Video tertunda. |

Audit `npm audit --omit=dev` melaporkan nol temuan pada ketiga paket. Audit lengkap mobile masih melaporkan temuan kategori moderat pada dependensi pengujian Jest (`glob` dan `minimatch` beserta dependensi terkait). Hasil runtime dan alat pengujian dicatat terpisah.

## Registri API

Nama NusaJejak Culture API. Base URL `https://nusajejak.stei.site/api`. Swagger `https://nusajejak.stei.site/api/docs/`. JSON `https://nusajejak.stei.site/api/openapi.json`. Akses baca katalog terbuka, registrasi pengguna menggunakan Bearer. Perbarui entri NusaJejak setelah URL docs memberi HTTP 200 dan Try It Out publik terverifikasi.

## Penilaian internal kandidat

| Kategori | Skor /10 | Dasar dan koreksi |
| --- | ---: | --- |
| Fungsi | 8 | Katalog, akun dan kuota lokal lulus. Verifikasi ulang melalui HTTPS. |
| UI | 7 | Palet, foto beratribusi dan komponen konsisten. Verifikasi instalasi. |
| UX | 7 | Alur detail, filter, validasi, dan pemulihan sebagian. Uji perangkat fisik. |
| Kreativitas | 7 | Itinerari dari narasi, kota dan zona. Mitra acara kini hanya memiliki arsip yang cocok. |
| Integrasi | 8 | Dua sumber real, pemetaan dan uji kegagalan. Hosting dan uji publik belum tersedia. |
| DDD | 8 | Entitas dan batas sumber dipertahankan. Bandingkan laporan DDD yang diajukan. |
| Keamanan dan reliabilitas | 7 | Hash sesi, batas autentikasi, SQLite WAL dan isolasi. Audit runtime STB diperlukan. |
| Performa dan aksesibilitas | 6 | FlatList, query tertunda, cache dan label kontrol. Data performa native belum tersedia. |
| Pengujian dan kode | 8 | Suite Culture, Journey dan Jest. Uji Android/iOS serta persyaratan resmi tertunda. |
| Rilis dan akademik | 4 | Dokumen dan demo siap ditinjau. Origin, APK, video dan penyerahan tertunda. |
| Total | 70 | Skor internal kandidat. |

PAWM memiliki kandidat lokal, dengan rilis Android masih tertunda. TST memiliki integrasi live dari kandidat lokal, dengan akses publik dan video masih tertunda. Produksi membutuhkan preflight dan persetujuan operator. Penyerahan final membutuhkan lembar tugas, identitas kedua anggota, URL yang berfungsi, dan seluruh artefak rilis.

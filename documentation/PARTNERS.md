# Evaluasi API mitra

Pemeriksaan 3 Desember 2026 menggunakan GET pada dokumentasi dan endpoint baca yang dipublikasikan. Skala internal 1–5. Bobot relevansi DDD 25%, manfaat 25%, keandalan teramati 20%, dokumentasi 15%, kelayakan 10%, akses 5%. Keandalan hanya dinilai dari pemeriksaan saat itu.

| Kandidat | DDD | Manfaat | Keandalan | Docs | Kelayakan | Akses | Bobot /100 | Keputusan |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| LocalLoop | 5 | 4 | 4 | 5 | 4 | 5 | 89 | Dipilih. Discovery kegiatan komunitas. GET publik berhasil, tanpa header CORS pada probe Web. |
| ParkirIn · Sebatskuy | 4 | 4 | 4 | 5 | 5 | 5 | 86 | Dipilih. Zona parkir dekat destinasi dengan jarak dan data simulasi yang jelas. |
| ParkirKita · KitaMantap | 4 | 3 | 4 | 5 | 3 | 3 | 75 | Cadangan. Endpoint partner khusus meminta key dan data publik contoh hanya berisi tiga lokasi. |
| Dine-N-Dash · Tandaihadir | — | — | — | — | — | — | — | URL docs memberi HTTP 200 untuk halaman frontend, kontrak API belum terverifikasi. |

Dokumentasi LingoGo, TheDeadliners, Senandika Sunyi, PawPaw, Sabeb, MatchaBaoBei, StepSafe, KononKatanya, TubeSenamSKS, Bebas, Bisin dan DuoTrio mengembalikan HTTP 530. Veriqu gagal resolusi DNS. Kemampuan API layanan tersebut belum dinilai.

## Kontrak kerja yang diusulkan

| Isian | LocalLoop | ParkirIn |
| --- | --- | --- |
| Identitas | LocalLoop, kategori Tourism & Culture Exchange | Sebatskuy K02, kategori Smart City & Mobility |
| Origin dan rute | https://localloop.stei.fun · GET /api/events | https://sebatskuy.stei.site · GET /api/public/availability |
| Otorisasi | Public read. Rute /api/public/events dengan key memiliki kontrak tersendiri | Public read. X-API-Key opsional untuk tingkat kuota yang lebih tinggi |
| Query | location, event_format=in_person | near=lat,lng, radiusKm=2 |
| Respons | items[] dengan identitas, kategori, lokasi, status dan periode kegiatan | version, source, data[] dengan ID, nama, posisi, kapasitas, slot tersedia, tarif, mata uang dan waktu sumber |
| Validasi dan pemetaan | Kegiatan terbit dan tatap muka. Kota/kabupaten serta provinsi harus sesuai. Kegiatan lampau dan demo masuk arsip | Koordinat valid, slot konsisten, IDR. Hitung sendiri jarak garis lurus, urutkan dan ambil tiga zona dalam 2 km |
| Rate limit | Belum dikonfirmasi untuk GET /api/events. Cache 5 menit | Dokumentasi 30 permintaan/menit/IP tanpa key. Cache 30 detik |
| Error | Sumber tidak tersedia pada timeout, non-2xx atau skema buruk. 200 kosong adalah cakupan kosong | Sama. Destinasi tanpa koordinat menghasilkan no_coverage tanpa request |
| Penggunaan data | Tampilkan judul, kategori, lokasi dan tanggal dengan atribusi. Data pribadi dan reservasi dikecualikan | Tampilkan hanya data zona publik, atribusi dan label simulasi. Tanpa reservasi dan pembayaran |
| Kontak | Konfirmasi melalui pengurus tim LocalLoop | [Repositori Sebatskuy](https://github.com/mgalfathan/TST-PAWM-SEBATSKUYY) |
| Tanggung jawab | Mitra menjaga definisi DTO/kota, NusaJejak menjaga filter dan cache | Mitra menjaga skema dan penandaan simulasi, NusaJejak menjaga pencocokan koordinat dan penjelasan UI |

Kontrak kerja ini merupakan catatan implementasi dan usulan bagi kedua tim. Konfirmasi kontak, izin penggunaan untuk rilis publik, dan pemberitahuan perubahan masih menunggu tanggapan.

[Sumber LocalLoop](https://localloop.stei.fun/api/docs) · [Sumber ParkirIn](https://sebatskuy.stei.site/api/docs/) · [Sumber ParkirKita](https://kitamantap.stei.site/api/docs)

# Integrasi API mitra SET H

Pemeriksaan 9 Desember 2026 menginspeksi langsung spesifikasi OpenAPI dan endpoint live kedua mitra SET H: **k02-Senandika Sunyi** dan **k02-NEX (LangkahBelajar)**.

| Mitra SET H | Origin aktif | Spesifikasi OpenAPI | Status probe 9 Des 2026 | Peran di Rangkai Jejak |
| --- | --- | --- | --- | --- |
| **Senandika Sunyi (K02)** | `https://senandika-sunyi.stei.site` *(tunnel lama `azmizaf.my.id` HTTP 530)* | `/api/openapi.json` (HTTP 200) | `GET /api/health` dan `GET /api/destinations?limit=50` HTTP 200 (3 kurasi Bali); `/api/partner/destinations` HTTP 401 tanpa key | Rekomendasi persinggahan tenang & catatan lapangan terverifikasi (biaya, akses, etika, tanggal cek) di sekitar destinasi Bali |
| **NEX · LangkahBelajar (K02)** | `https://nex.stei.site` | `/api/openapi.json` (HTTP 200, OpenAPI 3.1.0) | `GET /api/health` HTTP 200; `GET /api/partner/skills` HTTP 401 tanpa `X-API-Key` (`skills:read`) | Panduan aktivitas belajar keluarga bertahap di lokasi budaya yang dipetakan dari keterampilan live NEX ke kategori, narasi, dan etika destinasi |

## Kontrak kerja SET H

| Isian | Senandika Sunyi (K02) | NEX · LangkahBelajar (K02) |
| --- | --- | --- |
| Identitas | Senandika Sunyi · Curated destinations & visitor feedback in Bali | NEX — LangkahBelajar · Family & caregiver guided learning |
| Origin dan rute | `https://senandika-sunyi.stei.site` · `GET /api/partner/destinations` (fallback publik `GET /api/destinations`) | `https://nex.stei.site` · `GET /api/partner/skills` |
| Otorisasi | `X-API-Key` melalui `SENANDIKA_API_KEY` di Journey API; rute baca publik tersedia tanpa key | `X-API-Key` berskup `skills:read` melalui `NEX_API_KEY` di Journey API (tanpa mengekspos data anak) |
| Query | `limit=50` | Tidak ada parameter query |
| Respons | Array `Destination`: `slug`, `title`, `category`, `latitude`, `longitude`, `review`, `cost`, `access`, `etiquette`, `checked_on`, `published_at`, `rating_average`, `rating_count`, `like_count` | `{ skills: [{ code, maxLevel }] }` dengan `code` ∈ `READING`, `WRITING`, `COUNTING`, `INSTRUCTIONS`, `ENGAGEMENT`, `ROUTINE` |
| Validasi dan pemetaan | Hanya dipanggil untuk destinasi Provinsi Bali (luar Bali → `no_coverage`). Hitung jarak Haversine (termasuk fallback koordinat Ubud), filter ≤ 35 km, urutkan 3 terdekat, tandai entri contoh (`demo-*` / `"Contoh"`) | Validasi skema Zod, petakan kategori destinasi (`Seni`/`Kriya`, `Situs sejarah`, `Kampung adat`/`Tradisi`) ke 3 keterampilan relevan beserta tahap `1..maxLevel` dan panduan kontekstual |
| Cache & ketahanan | Cache 5 menit; timeout 3,5 detik; 1 retry pada 502/503/504 | Cache 10 menit; timeout 3,5 detik; tanpa retry pada 401/403/429 atau saat `NEX_API_KEY` belum diisi (`unavailable`) |
| Penggunaan data | Tampilkan judul, kategori, jarak, biaya, akses, etika, ulasan kurator, tanggal cek lapangan, dan tautan peta dengan atribusi dokumentasi | Tampilkan fokus belajar keluarga, tahap keterampilan, dan aktivitas pengamatan budaya tanpa data pribadi anak/pengasuh |

Pertukaran `SENANDIKA_API_KEY` dan `NEX_API_KEY` (`skills:read`) dilakukan antar pengelola tim dan dipasang hanya pada environment server `journey-api`.

[Dokumentasi Senandika Sunyi](https://senandika-sunyi.stei.site/api/docs) · [Dokumentasi NEX LangkahBelajar](https://nex.stei.site/api/docs)

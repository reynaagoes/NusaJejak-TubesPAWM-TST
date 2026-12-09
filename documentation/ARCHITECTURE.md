# Arsitektur NusaJejak

```mermaid
flowchart LR
    Mobile["Expo · Stack + Tabs"] -->|HTTPS JSON| Edge["Cloudflare → gateway STB"]
    Edge --> Culture["Culture API · Express"]
    Culture --> Catalog["Katalog TypeScript"]
    Culture --> DB["SQLite WAL · volume Culture"]
    Mobile -->|HTTPS GET /api/journeys/:id| Journey["Journey API · host di luar STB"]
    Journey -->|GET detail destinasi| Edge
    Journey -->|Kurasi persinggahan Bali| Senandika["Senandika Sunyi · K02"]
    Journey -->|Taksonomi tahap belajar| NEX["NEX · LangkahBelajar K02"]
    DB -. "snapshot konsisten, bila terotorisasi" .-> VM["VM backup / staging · belum tersedia"]
```

Pengembangan lokal mengganti kedua origin HTTPS dengan dua proses loopback independen. Staging memakai image dan data terisolasi. Lokasi STB, VM, dan endpoint rilis publik masih memerlukan verifikasi operator.

```mermaid
flowchart LR
    Tabs["Tabs"] --> Beranda & Jelajahi & Kegiatan & Profil
    Beranda --> Pilih["Pilih destinasi"]
    Jelajahi --> Destinasi["Detail destinasi"]
    Destinasi --> Jejak["Rangkai Jejak"]
    Pilih --> Jejak
    Jejak --> Destinasi
    Kegiatan --> Detail["Detail kegiatan"]
    Detail --> Form["Pendaftaran"]
    Form --> Login
    Login --> Daftar["Buat akun"]
    Login -->|lanjutkan| Form
    Profil --> Login & Daftar
    Profil --> Tersimpan["Jelajahi · tersimpan"]
```

## Penelusuran DDD

Konteks diverifikasi dari komentar dan model pada skema Prisma dan layanan konteks repo referensi. Laporan DDD yang diajukan dan lembar tugas resmi belum ditemukan. Nama konsep dan klasifikasi di bawah mengikuti sumber repo dan brief V2.

| Konsep / konteks | Tipe / aturan | Implementasi dan API | Layar dan verifikasi | Gap |
| --- | --- | --- | --- | --- |
| Destinasi / Cultural Narrative & Exchange, inti | Entitas. ID dan slug unik. Opsional koordinat valid. | Catalog, GET /api/destinations dan /:id | Jelajahi, detail, tes katalog HTTP | Katalog terkurasi melalui kode |
| Narasi / konteks budaya, inti | Narasi bersumber pada detail. | Destination.narrative, GET detail | Detail menautkan sumber | Moderasi kontribusi dan cerita pengguna di repo referensi |
| Kegiatan / konteks budaya, inti | Entitas. Relasi wajib. Daftar hanya terbit. Simulasi eksplisit. | Catalog, GET /api/events dan /:id | Kegiatan, detail, tes katalog | Jadwal nyata dan pengelolaan penyelenggara |
| Pendaftaran / konteks budaya, inti | Entitas. Satu akun per kegiatan. Waktu, status dan kapasitas diperiksa dalam transaksi. | Store, POST /api/events/:id/register | Form, konfirmasi, tes kuota dan konkurensi | Pembatalan dan riwayat peserta |
| Lokasi / Location & Transit Access, pendukung | Koordinat sebagai nilai; persinggahan Bali dalam 35 km. | Catalog, adapter Senandika Sunyi | Detail peta dan Rangkai Jejak, tes radius & cakupan provinsi | Kurasi Senandika khusus Bali; transit/OSRM belum dibawa ke aplikasi |
| Identitas dan sesi / generik | Scrypt, hash token, TTL satu jam. | Auth, /api/auth/* | Login, Daftar, Profil, tes restart | Peran kontributor dan admin di repo referensi |
| Bookmark / pendukung | Set ID lokal per perangkat. | AsyncStorage | Jelajahi, Profil, Rangkai Jejak | Sinkronisasi antar perangkat |

## Batas antar layanan

Culture API tetap berwenang atas destinasi, narasi dan pendaftaran NusaJejak. Senandika Sunyi memiliki kurasi persinggahan dan catatan lapangan di Bali. NEX LangkahBelajar memiliki taksonomi keterampilan dan batas tahap pembelajaran keluarga. Journey API menerjemahkan DTO mitra, menyimpan `X-API-Key` hanya di sisi server, mencocokkan lokasi serta konteks budaya, dan tidak menulis balik ke sumber. Rute publik tidak mengirim sesi, email, data anak, atau posisi pengguna. Nama host mitra divalidasi dan redirect upstream ditolak.

import type { Destination } from './catalog.ts';

function photo(folder: string, file: string, credit: string) {
  return {
    coverImageUrl: `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder}/${file}/1280px-${file}`,
    coverSourceUrl: `https://commons.wikimedia.org/wiki/File:${file}`,
    coverCredit: credit,
  };
}

// Adapted from the original NusaJejak seed. These are sample catalog records for real places.
function heritage(record: Omit<Destination, 'id' | 'isSample'>): Destination {
  return { ...record, id: record.slug, isSample: true };
}

export const heritageDestinations = [
  heritage({
    slug: 'kampung-naga', name: 'Kampung Naga', regency: 'Kabupaten Tasikmalaya', province: 'Jawa Barat',
    category: 'Kampung adat', latitude: -7.360957, longitude: 107.992306,
    summary: 'Permukiman adat Sunda di lembah Sungai Ciwulan.',
    overview: 'Kampung Naga berada di Desa Neglasari, Kecamatan Salawu. Lanskap kampung mencakup permukiman, sawah, sungai, dan hutan keramat.',
    etiquette: ['Ikuti petunjuk warga tentang area yang boleh dikunjungi.', 'Minta izin sebelum memotret warga dan rumah.'],
    ...photo('e/e0', 'View_of_Naga_village.jpg', 'paulus68 / Wikimedia Commons · CC BY 2.0'),
    coverImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e0/View_of_Naga_village.jpg',
    coverAsset: 'kampung-naga',
    narrative: {
      title: 'Tata ruang kampung adat',
      body: 'Di utara dan timur kampung mengalir Sungai Ciwulan. Sawah berada di sisi selatan, sementara hutan keramat di sisi barat berkaitan dengan penghormatan kepada leluhur.',
      sourceLabel: 'RPPLH Provinsi Jawa Barat 2023–2053',
      sourceUrl: 'https://peraturan.go.id/files/perda-provinsi-jawa-barat-no-4-tahun-2023.pdf',
    },
  }),
  heritage({
    slug: 'pulau-penyengat', name: 'Pulau Penyengat', regency: 'Kota Tanjungpinang', province: 'Kepulauan Riau',
    category: 'Situs sejarah', latitude: 0.92777778, longitude: 104.4175,
    summary: 'Jejak Kesultanan Riau-Lingga dan kesusastraan Melayu di Tanjungpinang.',
    overview: 'Pulau ini berada di seberang Tanjungpinang. Masjid Raya Sultan Riau dan kompleks makam merupakan bagian dari lanskap cagar budayanya.',
    etiquette: ['Berpakaian sopan saat mengunjungi masjid atau makam.', 'Hormati waktu ibadah dan petunjuk pengelola.'],
    ...photo('7/7c', 'Pulau_Penyengat.jpg', 'Achmad Rabin Taim / Wikimedia Commons · CC BY 2.0'),
    coverAsset: 'pulau-penyengat',
    narrative: {
      title: 'Warisan Riau-Lingga',
      body: 'Pulau Penyengat pernah menjadi tempat kedudukan para raja Riau-Lingga dan berperan dalam perkembangan budaya Melayu. Situs yang didata di pulau ini mencakup makam Raja Ali Haji dan Masjid Raya Sultan Riau.',
      sourceLabel: 'Prosiding Balai Arkeologi Jawa Barat',
      sourceUrl: 'https://prosidingbalarjabar.kemdikbud.go.id/index.php/seminar/article/download/78/62/379',
    },
  }),
  heritage({
    slug: 'desa-penglipuran', name: 'Desa Adat Penglipuran', regency: 'Kabupaten Bangli', province: 'Bali',
    category: 'Kampung adat', latitude: -8.422, longitude: 115.359,
    summary: 'Desa adat dengan deretan pekarangan tradisional dan kawasan hutan bambu.',
    overview: 'Pekarangan rumah tradisional tersusun di sepanjang jalan utama desa. Tata ruangnya menjadi bagian dari identitas Penglipuran.',
    etiquette: ['Jaga kebersihan kawasan desa.', 'Masuk ke pekarangan warga hanya dengan izin.'],
    ...photo('8/8d', 'ID-bali-penglipuran-2.jpg', 'Balou46 / Wikimedia Commons · CC BY-SA 4.0'),
    coverAsset: 'desa-penglipuran',
    narrative: {
      title: 'Tata ruang dan warisan desa',
      body: 'Tata ruang tradisional Penglipuran terlihat dari susunan pekarangan dan jalan utamanya. Di sekitar permukiman, kawasan hutan bambu menjadi bagian dari lingkungan desa.',
      sourceLabel: 'Indonesia Travel',
      sourceUrl: 'https://www.indonesia.travel/id/id/travel-ideas/culture/10-destinasi-wisata-budaya-bali-yang-sayang-dilewatkan',
    },
  }),
  heritage({
    slug: 'situs-gunung-padang', name: 'Situs Megalitikum Gunung Padang', regency: 'Kabupaten Cianjur', province: 'Jawa Barat',
    category: 'Situs sejarah', latitude: -6.993939, longitude: 107.056273,
    summary: 'Situs punden berundak dengan susunan batu di perbukitan Cianjur.',
    overview: 'Situs Gunung Padang berada di Desa Karyamukti, Kecamatan Campaka. Usia serta tahapan pembangunan situs masih menjadi bahan penelitian.',
    etiquette: ['Ikuti jalur kunjungan dan arahan pengelola.', 'Jangan memindahkan, memanjat, atau mencoret batu situs.'],
    ...photo('c/c8', 'Situs_Megalitikum_Gunung_Padang_Cianjur.jpg', 'RaiyaniM / Wikimedia Commons · CC BY-SA 4.0'),
    narrative: {
      title: 'Tinggalan punden berundak',
      body: 'Teras berundak dan susunan batu merupakan ciri yang tercatat di situs ini. Kajian arkeologi menempatkan susunan tersebut dalam pembahasan pemanfaatan batu sebagai penahan teras.',
      sourceLabel: 'Kajian arkeologi di Garuda Kemdikbud',
      sourceUrl: 'https://download.garuda.kemdikbud.go.id/article.php?article=737964&val=11636',
    },
  }),
  heritage({
    slug: 'tenganan-pegringsingan', name: 'Desa Tenganan Pegringsingan', regency: 'Kabupaten Karangasem', province: 'Bali',
    category: 'Kriya', latitude: -8.4775, longitude: 115.56638889,
    summary: 'Desa Bali Aga yang dikenal dengan kain tenun gringsing.',
    overview: 'Warga Tenganan menjaga tradisi desa, termasuk kerajinan tenun dan aturan adat setempat.',
    etiquette: ['Minta izin sebelum memasuki pura atau bangunan adat.', 'Hormati arahan warga saat melihat proses menenun.'],
    ...photo('2/28', 'Teganan_200507-1.jpg', 'っ / Wikimedia Commons · CC BY-SA 3.0'),
    narrative: {
      title: 'Tenun ikat ganda gringsing',
      body: 'Perajin gringsing membentuk motif dengan mengikat dan mewarnai benang lungsin dan pakan sebelum ditenun. Keterampilan ini diwariskan di Tenganan.',
      sourceLabel: 'Indonesia Travel',
      sourceUrl: 'https://www.indonesia.travel/gb/en/tourism-village/desa-wisata-tenganan-pegringsingan',
    },
  }),
  heritage({
    slug: 'desa-trunyan', name: 'Desa Trunyan', regency: 'Kabupaten Bangli', province: 'Bali',
    category: 'Tradisi', latitude: -8.2525, longitude: 115.42555556,
    summary: 'Desa Bali Aga di tepi Danau Batur dengan tradisi mepasah.',
    overview: 'Desa Trunyan berada di sisi timur Danau Batur, Kecamatan Kintamani. Setra Wayah merupakan salah satu tempat yang berkaitan dengan tradisi pemakaman warga.',
    etiquette: ['Jaga sikap di sekitar area pemakaman yang sakral.', 'Tanyakan aturan kunjungan dan izin memotret kepada warga.'],
    ...photo('b/b5', 'Trunyan_200507.jpg', 'っ / Wikimedia Commons · CC BY-SA 3.0'),
    narrative: {
      title: 'Tradisi mepasah',
      body: 'Mepasah adalah tata cara pemakaman setempat yang berbeda dari kremasi. Tradisi ini berkaitan dengan Setra Wayah dan pohon taru menyan.',
      sourceLabel: 'Indonesia Travel',
      sourceUrl: 'https://www.indonesia.travel/id/id/destination/bali-nusa-tenggara/bali/bukit-trunyan-bali',
    },
  }),
  heritage({
    slug: 'kanekes-baduy', name: 'Desa Kanekes (Masyarakat Baduy)', regency: 'Kabupaten Lebak', province: 'Banten',
    category: 'Kampung adat', latitude: -6.64305556, longitude: 106.24277778,
    summary: 'Permukiman masyarakat adat Baduy di Kecamatan Leuwidamar.',
    overview: 'Kanekes merupakan wilayah masyarakat Baduy atau Urang Kanekes. Aturan kunjungan mengikuti ketentuan adat setempat.',
    etiquette: ['Ikuti arahan warga tentang batas kunjungan dan penggunaan perangkat.', 'Jangan memotret di wilayah yang melarang dokumentasi.'],
    ...photo('6/67', 'Raiyani_Muharramah-Pakaian_badui_luar_DSCF2964.jpg', 'RaiyaniM / Wikimedia Commons · CC BY-SA 4.0'),
    narrative: {
      title: 'Rumah adat Sulah Nyanda',
      body: 'Sulah Nyanda merupakan rumah panggung tradisional yang masih dapat dijumpai di permukiman masyarakat Baduy di Kanekes.',
      sourceLabel: 'Indonesia Travel',
      sourceUrl: 'https://www.indonesia.travel/id/id/travel-ideas/heritage/sulah-nyanda-house',
    },
  }),
  heritage({
    slug: 'museum-kaa', name: 'Museum Konperensi Asia Afrika', regency: 'Kota Bandung', province: 'Jawa Barat',
    category: 'Situs sejarah', latitude: -6.921216, longitude: 107.609597,
    summary: 'Museum diplomasi di kompleks Gedung Merdeka, Jalan Asia Afrika.',
    overview: 'Museum ini menempati kompleks tempat Konferensi Asia Afrika berlangsung pada 1955. Kunjungan dapat dimulai dari Jalan Asia Afrika No. 65.',
    etiquette: ['Periksa jadwal kunjungan di situs museum.', 'Ikuti petunjuk petugas tentang dokumentasi di ruang pamer.'],
    coverImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e8/Gedung_Merdeka_Bandung.JPG',
    coverSourceUrl: 'https://commons.wikimedia.org/wiki/File:Gedung_Merdeka_Bandung.JPG',
    coverCredit: 'Psetiadharma / Wikimedia Commons · Domain publik',
    coverAsset: 'museum-kaa',
    narrative: {
      title: 'Dari konferensi menjadi museum',
      body: 'Konferensi tahun 1955 mempertemukan negara-negara Asia dan Afrika di Bandung. Museum diresmikan pada 1980 untuk merawat ingatan tentang pertemuan tersebut dan pengaruhnya.',
      sourceLabel: 'Kementerian Luar Negeri · Museum KAA',
      sourceUrl: 'https://mkaa.kemlu.go.id/halaman/Tentang-Museum-KAA',
    },
  }),
];

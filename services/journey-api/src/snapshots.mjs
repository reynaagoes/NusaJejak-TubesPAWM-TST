import { buildNexGuide, computeDistanceKm, isBaliDestination, resolveCoordinates } from './partners.mjs';

export const SNAPSHOT_CACHED_AT = '2026-12-09T10:00:00Z';
export const FALLBACK_NOTE = 'Layanan mitra sedang tidak terjangkau; menampilkan kurasi tersimpan terakhir.';

const senandikaCachedSpots = [
  {
    slug: 'jalur-campuhan-sunyi',
    title: 'Jalur Punggungan Campuhan Pagi',
    category: 'Nature',
    latitude: -8.5038,
    longitude: 115.2546,
    review: 'Jalur jalan kaki tenang di antara hamparan ilalang dan lembah sungai sebelum keramaian siang di pusat Ubud.',
    cost: 'Gratis',
    access: 'Akses jalan setapak dari area Pura Gunung Lebah.',
    etiquette: 'Jaga suara tetap pelan, bawa pulang sampah, dan beri jalan bagi warga yang sembahyang.',
    checkedOn: '2026-12-08',
    ratingAverage: 4.8,
    ratingCount: 12,
    isSample: false,
  },
  {
    slug: 'taman-saraswati-senja',
    title: 'Pelataran Air Pura Taman Saraswati',
    category: 'Culture',
    latitude: -8.5064,
    longitude: 115.2607,
    review: 'Sudut kontemplatif dengan kolam teratai dan ukiran batu Bali yang teduh di sore hari.',
    cost: 'Gratis di area pelataran luar',
    access: 'Berjalan kaki 3 menit dari simpang Puri Saren Ubud.',
    etiquette: 'Kenakan pakaian sopan dan jangan melangkahi sesajen di pelataran.',
    checkedOn: '2026-12-08',
    ratingAverage: 4.7,
    ratingCount: 9,
    isSample: false,
  },
  {
    slug: 'hutan-bambu-penglipuran',
    title: 'Koridor Hutan Bambu Penglipuran',
    category: 'Nature',
    latitude: -8.4198,
    longitude: 115.3596,
    review: 'Hutan bambu adat yang sejuk dan tertata di bagian utara desa, ideal untuk berjalan perlahan tanpa kendaraan bermotor.',
    cost: 'Termasuk tiket masuk desa adat',
    access: 'Terhubung langsung dari ujung utara jalan utama Desa Penglipuran.',
    etiquette: 'Hindari merusak rumpun bambu dan patuhi batas jalur suci pura.',
    checkedOn: '2026-12-08',
    ratingAverage: 4.9,
    ratingCount: 14,
    isSample: false,
  },
];

const nexCachedSkills = [
  { code: 'READING', maxLevel: 3 },
  { code: 'WRITING', maxLevel: 2 },
  { code: 'COUNTING', maxLevel: 3 },
  { code: 'INSTRUCTIONS', maxLevel: 2 },
  { code: 'ENGAGEMENT', maxLevel: 2 },
  { code: 'ROUTINE', maxLevel: 2 },
];

export function getSenandikaSnapshot(destination) {
  if (!isBaliDestination(destination)) return null;
  const coords = resolveCoordinates(destination);
  const withDistance = senandikaCachedSpots.map(spot => ({
    ...spot,
    distanceKm: coords
      ? computeDistanceKm(coords.latitude, coords.longitude, spot.latitude, spot.longitude)
      : null,
  }));
  const sorted = coords
    ? withDistance.filter(spot => spot.distanceKm !== null && spot.distanceKm <= 35)
      .sort((a, b) => a.distanceKm - b.distanceKm)
    : withDistance;
  return sorted.slice(0, 3);
}

export function getNexSnapshot(destination) {
  return buildNexGuide(nexCachedSkills, destination);
}

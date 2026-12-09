import { heritageDestinations } from './heritage-destinations.ts';

export type Destination = {
  id: string; slug: string; isSample: boolean; name: string; province: string; regency: string;
  category: string; summary: string; overview: string; etiquette: string[];
  latitude?: number; longitude?: number; coverImageUrl?: string; coverCredit?: string;
  coverAsset?: string; coverSourceUrl?: string;
  narrative?: { title: string; body: string; sourceLabel: string; sourceUrl: string };
};

export const destinations: Destination[] = [
  {
    id: 'ubud', slug: 'ubud', isSample: true, name: 'Ubud', province: 'Bali', regency: 'Gianyar',
    category: 'Seni', summary: 'Seni pertunjukan dan kriya di Bali.',
    overview: 'Jelajahi karya perajin dan seni pertunjukan setempat.', etiquette: ['Minta izin sebelum memotret.'],
    latitude: -8.5069, longitude: 115.2625,
    coverImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/UbudPalace.jpg/960px-UbudPalace.jpg',
    coverSourceUrl: 'https://commons.wikimedia.org/wiki/File:UbudPalace.jpg',
    coverCredit: 'Torbenbrinker / Wikimedia Commons · CC BY-SA 4.0',
    coverAsset: 'ubud',
  },
  {
    id: 'kotagede', slug: 'kotagede', isSample: true, name: 'Kotagede', province: 'DI Yogyakarta',
    regency: 'Kota Yogyakarta', category: 'Kriya', summary: 'Warisan kota tua dan kerajinan perak.',
    overview: 'Kotagede pernah menjadi pusat pemerintahan Mataram Islam. Pasar dan lingkungan permukiman lama masih menjadi bagian dari kawasan bersejarah ini.',
    etiquette: ['Hormati aturan kunjungan bengkel.'],
    coverImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/14/Pelataran_Depan_Masjid_Gedhe_Mataram_Kotagede.jpg',
    coverSourceUrl: 'https://commons.wikimedia.org/wiki/File:Pelataran_Depan_Masjid_Gedhe_Mataram_Kotagede.jpg',
    coverCredit: 'Dyahartiyana / Wikimedia Commons · CC BY-SA 4.0',
    coverAsset: 'kotagede',
    narrative: {
      title: 'Kerajinan perak Kotagede',
      body: 'Kotagede berkembang sebagai kawasan perdagangan dan kerajinan pada masa Mataram Islam. Tradisi mengolah perak kemudian menjadi salah satu keterampilan yang paling dikenal dari kawasan ini.',
      sourceLabel: 'Dinas Kebudayaan Kota Yogyakarta',
      sourceUrl: 'https://kebudayaan.jogjakota.go.id/page/index/kerajinan-perak-kotagede',
    },
  },
  {
    id: 'wae-rebo', slug: 'wae-rebo', isSample: true, name: 'Kampung Adat Wae Rebo',
    province: 'Nusa Tenggara Timur', regency: 'Kabupaten Manggarai', category: 'Kampung adat',
    summary: 'Kampung adat Manggarai di dataran tinggi yang dikenal dengan rumah kerucut Mbaru Niang.',
    overview: 'Wae Rebo berada di pegunungan Flores bagian barat. Rumah adat Mbaru Niang merupakan bagian dari warisan budaya masyarakat Manggarai.',
    etiquette: ['Ikuti arahan warga dan pemandu setempat.', 'Minta izin sebelum memotret warga, rumah, atau upacara adat.', 'Bawa kembali sampah Anda.'],
    latitude: -8.77, longitude: 120.28416667,
    coverImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Wae_Rebo_di_Pagi_Hari.jpg/1280px-Wae_Rebo_di_Pagi_Hari.jpg',
    coverCredit: 'Mahmur marganti / Wikimedia Commons, CC BY-SA 4.0',
    coverAsset: 'wae-rebo',
    coverSourceUrl: 'https://commons.wikimedia.org/wiki/File:Wae_Rebo_di_Pagi_Hari.jpg',
    narrative: {
      title: 'Pelestarian rumah Mbaru Niang',
      body: 'Warga Wae Rebo dan para arsitek bekerja sama membangun kembali tujuh rumah adat dengan teknik setempat. UNESCO memberikan Award of Excellence kepada proyek pelestarian ini pada 2012.',
      sourceLabel: 'UNESCO · Penghargaan Pelestarian 2012',
      sourceUrl: 'https://articles.unesco.org/sites/default/files/medias/fichiers/2023/06/2012-winners.pdf',
    },
  },
  ...heritageDestinations,
];

export type CulturalEvent = {
  id: string; destinationId: string; title: string; description: string; meetingPoint: string;
  isSample: boolean; startAt: string; endAt: string; capacity: number | null; status: 'PUBLISHED' | 'DRAFT' | 'CANCELLED';
};

export const events: CulturalEvent[] = [
  { id: 'demo-tari', destinationId: 'ubud', title: 'Lokakarya Tari Bali', description: 'Kegiatan contoh untuk mengenal gerak dasar tari Bali.', meetingPoint: 'Balai komunitas (contoh)', startAt: '2030-06-15T02:00:00Z', endAt: '2030-06-15T04:00:00Z', capacity: 12, status: 'PUBLISHED', isSample: true },
  { id: 'demo-perak', destinationId: 'kotagede', title: 'Lokakarya Perak Kotagede', description: 'Kegiatan contoh untuk mengenal teknik dasar kriya perak.', meetingPoint: 'Bengkel komunitas (contoh)', startAt: '2030-06-22T02:00:00Z', endAt: '2030-06-22T04:00:00Z', capacity: 8, status: 'PUBLISHED', isSample: true },
];

export function createCatalog(destinationRows: readonly Destination[], eventRows: readonly CulturalEvent[]) {
  const destinationsByKey = new Map<string, Destination>();
  const destinationIds = new Set(destinationRows.map(destination => destination.id));
  for (const destination of destinationRows) {
    for (const key of new Set([destination.id, destination.slug])) {
      if (!key.trim() || destinationsByKey.has(key)) throw new Error(`Duplicate or empty destination key: ${key}`);
      destinationsByKey.set(key, destination);
    }
    const { latitude, longitude } = destination;
    if (latitude !== undefined || longitude !== undefined) {
      if (latitude === undefined || longitude === undefined || !Number.isFinite(latitude)
        || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
        throw new Error(`Invalid coordinates for destination: ${destination.id}`);
      }
    }
  }

  const eventsById = new Map<string, CulturalEvent>();
  for (const event of eventRows) {
    if (!event.id.trim() || eventsById.has(event.id)) throw new Error(`Duplicate or empty event ID: ${event.id}`);
    if (!destinationIds.has(event.destinationId)) throw new Error(`Unknown destination for event: ${event.id}`);
    if (!(Date.parse(event.startAt) < Date.parse(event.endAt))) throw new Error(`Invalid event dates: ${event.id}`);
    if (event.capacity !== null && (!Number.isSafeInteger(event.capacity) || event.capacity < 1)) {
      throw new Error(`Invalid event capacity: ${event.id}`);
    }
    eventsById.set(event.id, event);
  }

  const published = eventRows.filter(event => event.status === 'PUBLISHED')
    .sort((first, second) => Date.parse(first.startAt) - Date.parse(second.startAt));
  return {
    getDestination: (key: string) => destinationsByKey.get(key),
    getEvent: (id: string) => eventsById.get(id),
    listEvents: (destinationId?: string, upcoming = false, now = Date.now()) =>
      published.filter(event => (!destinationId || event.destinationId === destinationId)
        && (!upcoming || Date.parse(event.endAt) >= now)),
  };
}

export function destinationCard(destination: Destination) {
  const card = { ...destination };
  delete card.narrative;
  return card;
}

export const catalog = createCatalog(destinations, events);

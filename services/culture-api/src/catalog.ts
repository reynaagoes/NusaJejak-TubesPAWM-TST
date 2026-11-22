export const destinations = [
  { id: 'ubud', slug: 'ubud', isSample: true, name: 'Ubud', province: 'Bali', regency: 'Gianyar', category: 'Seni', summary: 'Seni pertunjukan dan kriya di Bali.', overview: 'Jelajahi karya perajin dan seni pertunjukan setempat.', etiquette: ['Minta izin sebelum memotret.'] },
  { id: 'kotagede', slug: 'kotagede', isSample: true, name: 'Kotagede', province: 'DI Yogyakarta', regency: 'Kota Yogyakarta', category: 'Kriya', summary: 'Warisan kota tua dan kerajinan perak.', overview: 'Temui perajin dan pelajari proses pembuatan kerajinan perak.', etiquette: ['Hormati aturan kunjungan bengkel.'] },
];

export type CulturalEvent = {
  id: string; destinationId: string; title: string; description: string; meetingPoint: string;
  isSample: boolean; startAt: string; endAt: string; capacity: number | null; status: 'PUBLISHED' | 'DRAFT' | 'CANCELLED';
};

export const events: CulturalEvent[] = [
  { id: 'demo-tari', destinationId: 'ubud', title: 'Lokakarya Tari Bali', description: 'Kegiatan contoh untuk mengenal gerak dasar tari Bali.', meetingPoint: 'Balai komunitas (contoh)', startAt: '2030-06-15T02:00:00Z', endAt: '2030-06-15T04:00:00Z', capacity: 12, status: 'PUBLISHED', isSample: true },
  { id: 'demo-perak', destinationId: 'kotagede', title: 'Lokakarya Perak Kotagede', description: 'Kegiatan contoh untuk mengenal teknik dasar kriya perak.', meetingPoint: 'Bengkel komunitas (contoh)', startAt: '2030-06-22T02:00:00Z', endAt: '2030-06-22T04:00:00Z', capacity: 8, status: 'PUBLISHED', isSample: true },
];

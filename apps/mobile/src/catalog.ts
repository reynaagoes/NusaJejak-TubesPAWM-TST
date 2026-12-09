export type Destination = {
  id: string; slug?: string; name: string; province: string; regency: string;
  category: string; summary: string; isSample?: boolean;
  coverImageUrl?: string | null; coverCredit?: string | null; coverSourceUrl?: string | null; coverAsset?: string | null;
};
export type Event = {
  id: string; title: string; description: string; meetingPoint: string; startAt: string;
  isSample?: boolean; capacity?: number | null; spotsLeft: number | null;
  registeredCount?: number; status?: 'PUBLISHED' | 'DRAFT' | 'CANCELLED';
  registrationOpen: boolean; destination: Destination;
};
export type DestinationDetail = Destination & {
  overview: string; etiquette: string[]; events: Event[];
  latitude?: number; longitude?: number;
  narrative?: { title: string; body: string; sourceLabel: string; sourceUrl: string };
};

export function destinationLocation(destination: Destination) {
  return [destination.regency, destination.province].filter(Boolean).join(' · ');
}

export function destinationCoordinates(destination: DestinationDetail) {
  const { latitude, longitude } = destination;
  if (typeof latitude === 'number' && Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && typeof longitude === 'number' && Number.isFinite(longitude) && Math.abs(longitude) <= 180) {
    return `${latitude},${longitude}`;
  }
  return null;
}

export function destinationMapQuery(destination: DestinationDetail) {
  return destinationCoordinates(destination)
    ?? [destination.name, destination.regency, destination.province, 'Indonesia'].filter(Boolean).join(', ');
}

export function eventDate(date: string) {
  return new Date(date).toLocaleString('id-ID', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
  }) + ' WIB';
}

export function availability(event: Event) {
  if (event.status === 'CANCELLED') return 'Kegiatan dibatalkan';
  if (event.spotsLeft === 0) return 'Kuota penuh';
  if (!event.registrationOpen) return 'Pendaftaran ditutup';
  return event.spotsLeft === null ? 'Kuota tidak dibatasi' : `Sisa ${event.spotsLeft} tempat`;
}

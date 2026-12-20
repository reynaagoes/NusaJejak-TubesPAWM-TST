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

export type BadgeCode = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export type BadgeTier = {
  level: 1 | 2 | 3 | 4;
  code: BadgeCode;
  name: string;
  benefit: string;
  nextTierName: string | null;
  nextRequirement: string | null;
};

export type PeerRating = {
  id: number;
  eventId: string;
  eventTitle: string;
  raterUserId: string;
  raterName: string;
  score: number;
  comment: string;
  createdAt: string;
};

export type ParticipantTrust = {
  userId: string;
  fullName: string;
  bio: string;
  participants: number;
  registeredAt: string;
  subscriptionTier: 'FREE' | 'PLUS';
  avgRating: number;
  ratingCount: number;
  completedEventsCount: number;
  provincesVisitedCount: number;
  badge: BadgeTier;
  isSelf: boolean;
  canRate: boolean;
  myRating: { score: number; comment: string; createdAt: string } | null;
};

export type EventParticipantsResponse = {
  eventId: string;
  viewerIsParticipant: boolean;
  items: ParticipantTrust[];
};

export type PublicUserProfile = {
  userId: string;
  fullName: string;
  bio: string;
  subscriptionTier: 'FREE' | 'PLUS';
  avgRating: number;
  ratingCount: number;
  completedEventsCount: number;
  provincesVisitedCount: number;
  visitedProvinces: string[];
  badge: BadgeTier;
  recentRatings: PeerRating[];
};

export type UserProfile = PublicUserProfile & {
  email: string;
  subscriptionStartedAt: string | null;
  registrations: {
    id: string;
    eventId: string;
    eventTitle: string;
    destinationName: string;
    province: string;
    participants: number;
    createdAt: string;
  }[];
  subscriptionOrders: {
    id: string;
    planCode: string;
    amountIdr: number;
    status: string;
    createdAt: string;
  }[];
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

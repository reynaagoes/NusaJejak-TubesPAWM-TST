export type CommunityEvent = {
  id: number;
  title: string;
  category: string | null;
  location: string;
  startsAt: string;
  endsAt: string;
  phase: 'upcoming' | 'ongoing' | 'past';
  isSample: boolean;
};

export type ParkingZone = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  freeSlots: number;
  totalSlots: number;
  tariffPerHour: number;
  updatedAt: string;
};

export type Source<T> = {
  name: string;
  docs: string;
  status: 'available' | 'empty' | 'no_coverage' | 'unavailable';
  data: T | null;
};

export type Journey = {
  destinationId: string;
  partners: {
    localLoop: Source<{ active: CommunityEvent[]; archive: CommunityEvent[] }>;
    parkirIn: Source<ParkingZone[]>;
  };
};

export const journeyConfigured = Boolean(process.env.EXPO_PUBLIC_JOURNEY_API_URL?.trim());

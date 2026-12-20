export type CuratedSpot = {
  slug: string;
  title: string;
  category: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  review: string;
  cost: string;
  access: string;
  etiquette: string;
  checkedOn: string;
  ratingAverage: number | null;
  ratingCount: number;
  isSample: boolean;
};

export type SkillCode = 'READING' | 'WRITING' | 'COUNTING' | 'INSTRUCTIONS' | 'ENGAGEMENT' | 'ROUTINE';

export type LearningPrompt = {
  code: SkillCode;
  label: string;
  maxLevel: number;
  activity: string;
};

export type NexLearningGuide = {
  focus: string;
  prompts: LearningPrompt[];
};

export type Source<T> = {
  name: string;
  docs: string;
  status: 'available' | 'empty' | 'no_coverage' | 'unavailable';
  source?: 'live' | 'cached_snapshot' | 'unavailable';
  mitraStatus?: 'offline_fallback' | string;
  cachedAt?: string;
  fallbackNote?: string;
  data: T | null;
};

export type Journey = {
  destinationId: string;
  partners: {
    senandikaSunyi: Source<CuratedSpot[]>;
    nex: Source<NexLearningGuide>;
  };
};

export const journeyConfigured = Boolean(process.env.EXPO_PUBLIC_JOURNEY_API_URL?.trim());

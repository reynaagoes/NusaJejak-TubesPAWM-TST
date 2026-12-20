import { z } from 'zod';
import type { CulturalEvent } from './catalog.ts';

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().regex(/^(\+62|62|0)8[0-9]{7,12}$/),
  participants: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).pipe(z.number().int().min(1).max(10)),
  note: z.string().trim().max(500).optional(),
  agree: z.literal(true),
}).strict();

export type Registration = z.output<typeof registrationSchema>;

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(280).optional(),
}).strict().refine(data => data.fullName !== undefined || data.bio !== undefined, {
  message: 'Isi nama lengkap atau bio untuk diperbarui.',
});

export const userRatingSchema = z.object({
  targetUserId: z.string().trim().min(1).max(120),
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(400).optional(),
}).strict();

export type BadgeCode = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export type BadgeTier = {
  level: 1 | 2 | 3 | 4;
  code: BadgeCode;
  name: string;
  benefit: string;
  nextTierName: string | null;
  nextRequirement: string | null;
};

export function computeBadgeTier(input: {
  completedEventsCount: number;
  provincesVisitedCount: number;
  avgRating: number;
}): BadgeTier {
  const { completedEventsCount, provincesVisitedCount, avgRating } = input;
  if (completedEventsCount >= 10 && provincesVisitedCount >= 2 && avgRating >= 4.8) {
    return {
      level: 4,
      code: 'PLATINUM',
      name: 'Duta Budaya',
      benefit: 'Akses penuh komunitas lintas provinsi & lencana Platinum',
      nextTierName: null,
      nextRequirement: null,
    };
  }
  if (completedEventsCount >= 5 && avgRating >= 4.5) {
    return {
      level: 3,
      code: 'GOLD',
      name: 'Pelestari',
      benefit: 'Hak akses Sesi Intim/Terbatas & lencana Gold',
      nextTierName: 'Duta Budaya',
      nextRequirement: 'Ikuti 10 kegiatan di minimal 2 provinsi dengan rating minimal 4.8',
    };
  }
  if (completedEventsCount >= 2 && avgRating >= 4.0) {
    return {
      level: 2,
      code: 'SILVER',
      name: 'Penjelajah',
      benefit: 'Tampil dengan lencana Silver di daftar peserta sesi',
      nextTierName: 'Pelestari',
      nextRequirement: 'Ikuti 5 kegiatan dengan rating minimal 4.5',
    };
  }
  return {
    level: 1,
    code: 'BRONZE',
    name: 'Perintis',
    benefit: 'Mulai perjalanan budaya dan kumpulkan ulasan positif',
    nextTierName: 'Penjelajah',
    nextRequirement: 'Ikuti 2 kegiatan dengan rating minimal 4.0',
  };
}

export function registrationClosure(event: CulturalEvent, now: number) {
  if (event.status === 'CANCELLED') return 'Kegiatan ini telah dibatalkan.';
  if (event.status !== 'PUBLISHED') return 'Kegiatan belum diterbitkan.';
  if (!(now < Date.parse(event.startAt))) return 'Pendaftaran sudah ditutup karena kegiatan telah dimulai.';
  return null;
}

export function availability(event: CulturalEvent, registeredCount: number, now = Date.now()) {
  const spotsLeft = event.capacity === null ? null : Math.max(0, event.capacity - registeredCount);
  return {
    registeredCount,
    spotsLeft,
    registrationOpen: registrationClosure(event, now) === null && spotsLeft !== 0,
  };
}

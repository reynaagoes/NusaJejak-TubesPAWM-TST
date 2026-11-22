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

export function availability(event: CulturalEvent, registeredCount: number, now = Date.now()) {
  const spotsLeft = event.capacity === null ? null : Math.max(0, event.capacity - registeredCount);
  return {
    registeredCount,
    spotsLeft,
    registrationOpen: event.status === 'PUBLISHED' && now < Date.parse(event.startAt) && spotsLeft !== 0,
  };
}

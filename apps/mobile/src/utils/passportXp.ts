import type { BadgeCode } from '../catalog';

export const XP_RULES = {
  perEvent: 150,
  perProvince: 100,
  perRating: 40,
  highRatingBonus: 80,
  highRatingThreshold: 4.5,
} as const;

export const XP_MILESTONES: readonly {
  code: BadgeCode;
  level: 1 | 2 | 3 | 4;
  name: string;
  minXp: number;
  nextXp: number | null;
}[] = [
  { code: 'BRONZE', level: 1, name: 'Perintis', minXp: 0, nextXp: 300 },
  { code: 'SILVER', level: 2, name: 'Penjelajah', minXp: 300, nextXp: 700 },
  { code: 'GOLD', level: 3, name: 'Pelestari', minXp: 700, nextXp: 1300 },
  { code: 'PLATINUM', level: 4, name: 'Duta Budaya', minXp: 1300, nextXp: null },
];

export type PassportXpSummary = {
  currentXp: number;
  level: 1 | 2 | 3 | 4;
  code: BadgeCode;
  tierName: string;
  tierMinXp: number;
  nextTierXp: number | null;
  nextTierName: string | null;
  nextTierCode: BadgeCode | null;
  xpToNextTier: number;
  progressRatio: number;
  breakdown: {
    eventsXp: number;
    provincesXp: number;
    ratingsXp: number;
    bonusXp: number;
  };
};

export function computePassportXp(input: {
  completedEventsCount: number;
  provincesVisitedCount: number;
  ratingCount: number;
  avgRating: number;
}): PassportXpSummary {
  const eventsXp = Math.max(0, input.completedEventsCount) * XP_RULES.perEvent;
  const provincesXp = Math.max(0, input.provincesVisitedCount) * XP_RULES.perProvince;
  const ratingsXp = Math.max(0, input.ratingCount) * XP_RULES.perRating;
  const bonusXp = input.ratingCount > 0 && input.avgRating >= XP_RULES.highRatingThreshold
    ? XP_RULES.highRatingBonus
    : 0;
  const currentXp = eventsXp + provincesXp + ratingsXp + bonusXp;

  let current = XP_MILESTONES[0];
  for (const milestone of XP_MILESTONES) {
    if (currentXp >= milestone.minXp) current = milestone;
  }
  const nextMilestone = XP_MILESTONES.find(m => m.level === current.level + 1) ?? null;
  const nextTierXp = nextMilestone?.minXp ?? null;
  const xpToNextTier = nextTierXp !== null ? Math.max(0, nextTierXp - currentXp) : 0;
  const span = nextTierXp !== null ? nextTierXp - current.minXp : 1;
  const progressRatio = nextTierXp !== null
    ? Math.max(0, Math.min(1, (currentXp - current.minXp) / span))
    : 1;

  return {
    currentXp,
    level: current.level,
    code: current.code,
    tierName: current.name,
    tierMinXp: current.minXp,
    nextTierXp,
    nextTierName: nextMilestone?.name ?? null,
    nextTierCode: nextMilestone?.code ?? null,
    xpToNextTier,
    progressRatio,
    breakdown: {
      eventsXp,
      provincesXp,
      ratingsXp,
      bonusXp,
    },
  };
}

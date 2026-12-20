import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  // Original NusaJejak Neutral Surfaces (from git HEAD)
  canvas: '#F7F4EC',
  surface: '#FFFFFF',
  surfaceSoft: '#FAF8F3',
  surfaceMuted: '#EEF5F8',
  border: '#ECE6D6',
  borderStrong: '#DDD5C0',

  // Original Primary Dark (Deep Petrol Navy)
  navyDark: '#0C2A3B',
  navy: '#123B52',
  navyAccent: '#123B52',
  navyLight: '#123B52',
  navySoft: '#EEF5F8',
  navyBorder: '#D5E2E8',

  // Backward-compat aliases mapped strictly to original Navy
  tealDark: '#0C2A3B',
  teal: '#123B52',
  tealBright: '#123B52',
  tealLight: '#123B52',
  tealSoft: '#EEF5F8',
  tealBorder: '#D5E2E8',

  // Original Primary Accent (Burnt Terracotta)
  orangeDark: '#A34F2C',
  orange: '#A34F2C',
  orangeBright: '#C8754B',
  orangeLight: '#F3BEA1',
  orangeSoft: '#FAEFE6',
  orangeBorder: '#EED0BE',

  // Text Hierarchy & Uniform Icon Gray
  textPrimary: '#202B31',
  textSecondary: '#4B5563',
  textMuted: '#56636B',
  textLight: '#6B7280',
  iconGray: '#4B5563',

  // Minimal Semantic Status
  success: '#14574C',
  successSoft: '#EEF5F8',
  successBorder: '#C7DCE3',
  warning: '#A34F2C',
  warningSoft: '#FAEFE6',
  warningBorder: '#EED0BE',
  danger: '#7B3524',
  dangerSoft: '#F9EAE3',
  dangerBorder: '#E8C5BA',
  star: '#D97706',
  backdrop: 'rgba(12, 42, 59, 0.48)',
} as const;

// Solid color pairs (no gradient clutter, no decorative noise)
export const gradients = {
  heroNavy: ['#123B52', '#123B52'] as const,
  heroTeal: ['#123B52', '#123B52'] as const,
  ctaOrange: ['#A34F2C', '#A34F2C'] as const,
  plusPromo: ['#123B52', '#123B52'] as const,
  plusCard: ['#123B52', '#123B52'] as const,
  softNavy: ['#EEF5F8', '#F7F4EC'] as const,
};

// Uniform single neutral gray icon theme (no background boxes)
export const iconThemes = {
  explore: { color: '#4B5563', bg: 'transparent' },
  event: { color: '#4B5563', bg: 'transparent' },
  journey: { color: '#4B5563', bg: 'transparent' },
  passport: { color: '#4B5563', bg: 'transparent' },
  plus: { color: '#4B5563', bg: 'transparent' },
  saved: { color: '#4B5563', bg: 'transparent' },
  star: { color: '#4B5563', bg: 'transparent' },
} as const;

export const badgeTierStyles = {
  BRONZE: {
    text: '#7B3524',
    bg: '#FAEFE6',
    border: '#EED0BE',
    bar: '#A34F2C',
    icon: 'shield-outline' as const,
  },
  SILVER: {
    text: '#334155',
    bg: '#F1F5F9',
    border: '#CBD5E1',
    bar: '#56636B',
    icon: 'ribbon' as const,
  },
  GOLD: {
    text: '#92400E',
    bg: '#FEF3C7',
    border: '#FCD34D',
    bar: '#B45309',
    icon: 'medal' as const,
  },
  PLATINUM: {
    text: '#123B52',
    bg: '#EEF5F8',
    border: '#CBD5E1',
    bar: '#123B52',
    icon: 'diamond' as const,
  },
} as const;

export const radius = {
  card: 18,
  button: 12,
  input: 12,
  pill: 999,
  iconBox: 12,
  headerCurve: 26,
} as const;

export const shadows: Record<'card' | 'floating' | 'tabBar' | 'button', ViewStyle> = {
  card: Platform.select({
    ios: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: { elevation: 2 },
    default: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  })!,
  floating: Platform.select({
    ios: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
    android: { elevation: 4 },
    default: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
  })!,
  tabBar: Platform.select({
    ios: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: { elevation: 6 },
    default: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  })!,
  button: Platform.select({
    ios: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 5,
    },
    android: { elevation: 2 },
    default: {
      shadowColor: '#0C2A3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 5,
    },
  })!,
};

export const avatarPalette = [
  { bg: '#EEF5F8', text: '#123B52' },
  { bg: '#FAEFE6', text: '#A34F2C' },
  { bg: '#F1F5F9', text: '#202B31' },
  { bg: '#ECE6D6', text: '#56636B' },
] as const;

export const fonts = {
  body: 'PlusJakartaSansRegular',
  heading: 'PlusJakartaSansExtraBold',
} as const;

import type { ImageSourcePropType } from 'react-native';
import { avatarPalette } from '../theme/tokens';

const localDestinationCovers = new Map<string, ImageSourcePropType>([
  ['wae-rebo', require('../../assets/wae-rebo.jpg')],
  ['kampung-naga', require('../../assets/destinations/kampung-naga.jpg')],
  ['pulau-penyengat', require('../../assets/destinations/pulau-penyengat.jpg')],
  ['desa-penglipuran', require('../../assets/destinations/desa-penglipuran.jpg')],
  ['museum-kaa', require('../../assets/destinations/museum-kaa.jpg')],
  ['ubud', require('../../assets/destinations/ubud.jpg')],
  ['kotagede', require('../../assets/destinations/kotagede.jpg')],
]);

const fallbackGradients: Record<string, readonly [string, string]> = {
  Seni: ['#123B52', '#123B52'],
  Kriya: ['#0C2A3B', '#123B52'],
  'Kampung adat': ['#0C2A3B', '#123B52'],
  'Situs sejarah': ['#123B52', '#0C2A3B'],
  Tradisi: ['#123B52', '#A34F2C'],
  default: ['#123B52', '#123B52'],
};

export function resolveDestinationCover(input: {
  id?: string;
  slug?: string;
  coverAsset?: string | null;
  coverImageUrl?: string | null;
}): ImageSourcePropType | undefined {
  const key = input.coverAsset || input.slug || input.id;
  if (key && localDestinationCovers.has(key)) {
    return localDestinationCovers.get(key);
  }
  if (input.coverImageUrl?.startsWith('https://')) {
    return { uri: input.coverImageUrl };
  }
  return undefined;
}

export function resolveFallbackVisual(categoryOrTitle = ''): {
  colors: readonly [string, string];
  icon: 'color-palette' | 'hammer' | 'musical-notes' | 'compass' | 'home' | 'library' | 'sparkles';
} {
  const lower = categoryOrTitle.toLowerCase();
  if (lower.includes('tari') || lower.includes('musik')) {
    return { colors: ['#123B52', '#123B52'], icon: 'musical-notes' };
  }
  if (lower.includes('perak') || lower.includes('kriya') || lower.includes('tenun')) {
    return { colors: ['#0C2A3B', '#0C2A3B'], icon: 'hammer' };
  }
  if (lower.includes('sejarah') || lower.includes('museum')) {
    return { colors: ['#123B52', '#123B52'], icon: 'library' };
  }
  if (lower.includes('kampung') || lower.includes('adat')) {
    return { colors: ['#0C2A3B', '#0C2A3B'], icon: 'home' };
  }
  if (lower.includes('seni')) {
    return { colors: ['#123B52', '#123B52'], icon: 'color-palette' };
  }
  const direct = fallbackGradients[categoryOrTitle] ?? fallbackGradients.default;
  return { colors: direct, icon: 'compass' };
}

export function resolveEventCover(event: {
  title: string;
  destination: { id: string; slug?: string; coverAsset?: string | null; coverImageUrl?: string | null; category?: string };
}): ImageSourcePropType | undefined {
  return resolveDestinationCover(event.destination);
}

export function avatarColorFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return avatarPalette[Math.abs(hash) % avatarPalette.length];
}

export function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatRupiah(amount: number) {
  return 'Rp' + amount.toLocaleString('id-ID');
}

export function eventDateBadge(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleString('id-ID', { day: '2-digit', timeZone: 'Asia/Jakarta' });
  const month = date.toLocaleString('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' }).toUpperCase();
  const time = date.toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
  return { day, month, time: `${time} WIB` };
}

export const PLATFORM_FEE_IDR = 3000;

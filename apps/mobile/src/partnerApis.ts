import type { SkillCode } from './journey';
import { request } from './request.mjs';

export type SenandikaDestinationDto = {
  slug: string;
  title: string;
  category: string;
  latitude: number;
  longitude: number;
  review: string;
  cost: string;
  access: string;
  etiquette: string;
  checked_on: string;
};

export type NexSkillDto = {
  code: SkillCode;
  maxLevel: number;
};

const validSkills = new Set<string>(['READING', 'WRITING', 'COUNTING', 'INSTRUCTIONS', 'ENGAGEMENT', 'ROUTINE']);

function isNonEmptyString(value: unknown, maxLength = 4000): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

export function decodeSenandikaDestinations(payload: unknown): SenandikaDestinationDto[] {
  if (!Array.isArray(payload)) throw new Error('Kontrak Senandika Sunyi harus berupa daftar destinasi.');
  return payload.map(entry => {
    if (!entry || typeof entry !== 'object') throw new Error('Item destinasi Senandika Sunyi tidak valid.');
    const row = entry as Record<string, unknown>;
    if (
      !isNonEmptyString(row.slug, 80)
      || !isNonEmptyString(row.title, 500)
      || !isNonEmptyString(row.category, 60)
      || typeof row.latitude !== 'number' || !Number.isFinite(row.latitude) || Math.abs(row.latitude) > 90
      || typeof row.longitude !== 'number' || !Number.isFinite(row.longitude) || Math.abs(row.longitude) > 180
      || !isNonEmptyString(row.review, 4000)
      || !isNonEmptyString(row.cost, 500)
      || !isNonEmptyString(row.access, 500)
      || !isNonEmptyString(row.etiquette, 500)
      || !isNonEmptyString(row.checked_on, 32)
    ) {
      throw new Error('Field destinasi Senandika Sunyi tidak lengkap atau tidak valid.');
    }
    return {
      slug: row.slug,
      title: row.title,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      review: row.review,
      cost: row.cost,
      access: row.access,
      etiquette: row.etiquette,
      checked_on: row.checked_on,
    };
  });
}

export function decodeNexSkills(payload: unknown): NexSkillDto[] {
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { skills?: unknown }).skills)) {
    throw new Error('Kontrak NEX LangkahBelajar harus memuat daftar skills.');
  }
  const skills = (payload as { skills: unknown[] }).skills;
  if (skills.length === 0) throw new Error('Daftar skills NEX LangkahBelajar kosong.');
  return skills.map(entry => {
    if (!entry || typeof entry !== 'object') throw new Error('Item skill NEX tidak valid.');
    const row = entry as Record<string, unknown>;
    if (
      typeof row.code !== 'string' || !validSkills.has(row.code)
      || typeof row.maxLevel !== 'number' || !Number.isInteger(row.maxLevel) || row.maxLevel < 1 || row.maxLevel > 10
    ) {
      throw new Error('Kode atau tahap skill NEX tidak valid.');
    }
    return { code: row.code as SkillCode, maxLevel: row.maxLevel };
  });
}

function createPartnerAdapter(configuredUrl?: string) {
  const baseUrl = configuredUrl?.trim();
  return {
    configured: Boolean(baseUrl),
    async get<T>(path: string, decode: (payload: unknown) => T): Promise<T> {
      if (!baseUrl) throw new Error('URL API kelompok belum dikonfigurasi.');
      return decode(await request(baseUrl, path));
    },
  };
}

export const senandikaSunyiApi = createPartnerAdapter(
  process.env.EXPO_PUBLIC_SENANDIKA_API_URL || process.env.EXPO_PUBLIC_GROUP_1_API_URL,
);
export const nexApi = createPartnerAdapter(
  process.env.EXPO_PUBLIC_NEX_API_URL || process.env.EXPO_PUBLIC_GROUP_2_API_URL,
);

export const groupOneApi = senandikaSunyiApi;
export const groupTwoApi = nexApi;

import { z } from 'zod';

const shortText = z.string().trim().min(1).max(240);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);

export const destinationSchema = z.object({
  id: shortText,
  slug: shortText.optional(),
  name: shortText,
  regency: shortText,
  province: shortText,
  category: shortText.optional(),
  summary: z.string().trim().max(1000).optional(),
  etiquette: z.array(z.string().trim().min(1).max(500)).max(20).optional(),
  latitude: latitude.optional(),
  longitude: longitude.optional(),
  narrative: z.object({
    title: shortText,
    body: z.string().trim().min(1).max(4000),
    sourceLabel: shortText,
    sourceUrl: z.string().url().max(500),
  }).optional(),
});

const senandikaSchema = z.array(z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  title: z.string().trim().min(1).max(500),
  category: z.string().trim().min(1).max(60),
  latitude,
  longitude,
  review: z.string().trim().min(1).max(4000),
  cost: z.string().trim().min(1).max(500),
  access: z.string().trim().min(1).max(500),
  etiquette: z.string().trim().min(1).max(500),
  checked_on: isoDate,
  published_at: z.string().trim().min(1).max(64),
  rating_average: z.number().min(1).max(5).nullable(),
  rating_count: z.int().nonnegative(),
  like_count: z.int().nonnegative(),
})).max(200);

const skillCodes = ['READING', 'WRITING', 'COUNTING', 'INSTRUCTIONS', 'ENGAGEMENT', 'ROUTINE'];

const nexSkillsSchema = z.object({
  skills: z.array(z.object({
    code: z.enum(skillCodes),
    maxLevel: z.int().min(1).max(10),
  })).min(1).max(20),
});

export const sources = {
  senandikaSunyi: { name: 'Senandika Sunyi', docs: 'https://senandika-sunyi.stei.site/api/docs' },
  nex: { name: 'NEX · LangkahBelajar', docs: 'https://nex.stei.site/api/docs' },
};

const baliRadiusKm = 35;
const normal = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const demoMarker = /\b(?:test|tes|dummy|simulasi|demo|contoh)\b/i;

const fallbackCoordinates = new Map([
  ['ubud', { latitude: -8.5069, longitude: 115.2625 }],
  ['desa-penglipuran', { latitude: -8.4225, longitude: 115.359 }],
]);

export function resolveCoordinates(destination) {
  if (destination.latitude !== undefined && destination.longitude !== undefined) {
    return { latitude: destination.latitude, longitude: destination.longitude };
  }
  return fallbackCoordinates.get(destination.id)
    ?? (destination.slug ? fallbackCoordinates.get(destination.slug) : undefined)
    ?? null;
}

export async function senandikaSpots(read, destination, { origin = 'https://senandika-sunyi.stei.site', apiKey = '' } = {}) {
  if (normal(destination.province) !== 'bali') return null;
  const key = apiKey.trim();
  const path = key ? '/api/partner/destinations?limit=50' : '/api/destinations?limit=50';
  const headers = key ? { 'X-API-Key': key } : undefined;
  const items = await read(new URL(path, origin), senandikaSchema, headers);
  const coords = resolveCoordinates(destination);

  const mapped = items.map(item => {
    const rawDistance = coords ? distance(coords.latitude, coords.longitude, item.latitude, item.longitude) : null;
    const isSample = /^demo-/i.test(item.slug) || demoMarker.test(item.title) || demoMarker.test(item.review);
    return {
      slug: item.slug,
      title: item.title,
      category: item.category,
      latitude: item.latitude,
      longitude: item.longitude,
      distanceKm: rawDistance,
      review: item.review,
      cost: item.cost,
      access: item.access,
      etiquette: item.etiquette,
      checkedOn: item.checked_on,
      ratingAverage: item.rating_average,
      ratingCount: item.rating_count,
      isSample,
    };
  });

  const withinReach = coords
    ? mapped.filter(item => item.distanceKm !== null && item.distanceKm <= baliRadiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
    : mapped;

  return withinReach.slice(0, 3).map(item => ({
    ...item,
    distanceKm: item.distanceKm === null ? null : Math.round(item.distanceKm * 100) / 100,
  }));
}

const skillLabels = {
  READING: 'Membaca kisah budaya',
  WRITING: 'Jurnal jejak kunjungan',
  COUNTING: 'Pola, ruang, dan kronologi',
  INSTRUCTIONS: 'Mengikuti etika kunjungan',
  ENGAGEMENT: 'Pengamatan dan apresiasi',
  ROUTINE: 'Irama kunjungan keluarga',
};

function categoryPriority(category = '') {
  const key = normal(category);
  if (key.includes('sejarah')) {
    return {
      focus: 'Literasi sejarah dan pencatatan temuan keluarga',
      order: ['READING', 'WRITING', 'COUNTING', 'ENGAGEMENT', 'INSTRUCTIONS', 'ROUTINE'],
    };
  }
  if (key.includes('kampung') || key.includes('tradisi')) {
    return {
      focus: 'Kesiapan etika adat dan ritme kunjungan keluarga',
      order: ['ROUTINE', 'INSTRUCTIONS', 'ENGAGEMENT', 'READING', 'WRITING', 'COUNTING'],
    };
  }
  return {
    focus: 'Apresiasi seni, kriya, dan keterlibatan terarah',
    order: ['INSTRUCTIONS', 'ENGAGEMENT', 'COUNTING', 'READING', 'WRITING', 'ROUTINE'],
  };
}

function buildPrompt(code, destination) {
  const place = destination.name;
  const rule = destination.etiquette?.[0];
  const story = destination.narrative?.title;
  switch (code) {
    case 'READING':
      return story
        ? `Baca kisah “${story}” di ${place} bersama anak sesuai tahap baca.`
        : `Baca ringkasan latar budaya ${place} bersama anak sebelum berkeliling.`;
    case 'WRITING':
      return `Ajak anak mencatat atau menggambar satu temuan budaya dari ${place} di jurnal perjalanan.`;
    case 'COUNTING':
      return `Amati dan hitung pola motif, tata ruang bangunan, atau penanda waktu bersejarah di ${place}.`;
    case 'INSTRUCTIONS':
      return rule
        ? `Latih anak mengikuti etika kunjungan di ${place}: ${rule}`
        : `Latih anak mengikuti arahan pemandu dan tata krama setempat di ${place}.`;
    case 'ENGAGEMENT':
      return `Ajak anak mengamati detail kriya atau tradisi di ${place}, lalu ceritakan hal yang paling berkesan.`;
    case 'ROUTINE':
      return `Susun urutan kunjungan singkat dan jeda istirahat agar anak nyaman menghormati suasana di ${place}.`;
    default:
      return `Dampingi anak mengenal konteks budaya ${place} secara bertahap.`;
  }
}

export function buildNexGuide(skills, destination) {
  const byCode = new Map();
  for (const skill of skills) {
    if (!byCode.has(skill.code)) byCode.set(skill.code, skill.maxLevel);
  }
  const { focus, order } = categoryPriority(destination.category);
  const prompts = order
    .filter(code => byCode.has(code))
    .slice(0, 3)
    .map(code => ({
      code,
      label: skillLabels[code],
      maxLevel: byCode.get(code),
      activity: buildPrompt(code, destination),
    }));
  return { focus, prompts };
}

export async function nexLearningGuide(read, destination, { origin = 'https://nex.stei.site', apiKey = '' } = {}) {
  const key = apiKey.trim();
  if (!key) {
    const error = new Error('missing_api_key');
    error.kind = 'missing_api_key';
    throw error;
  }
  const { skills } = await read(new URL('/api/partner/skills', origin), nexSkillsSchema, { 'X-API-Key': key });
  return buildNexGuide(skills, destination);
}

export function isBaliDestination(destination) {
  return normal(destination.province) === 'bali';
}

export function computeDistanceKm(lat, lon, targetLat, targetLon) {
  return Math.round(distance(lat, lon, targetLat, targetLon) * 100) / 100;
}

function distance(lat, lon, targetLat, targetLon) {
  const radians = degrees => degrees * Math.PI / 180;
  const angle = Math.sin(radians(targetLat - lat) / 2) ** 2
    + Math.cos(radians(lat)) * Math.cos(radians(targetLat)) * Math.sin(radians(targetLon - lon) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, angle)));
}

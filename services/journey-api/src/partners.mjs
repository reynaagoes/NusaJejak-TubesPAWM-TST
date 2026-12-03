import { z } from 'zod';

const shortText = z.string().trim().min(1).max(240);
const timestamp = z.string().datetime({ offset: true });
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);

export const destinationSchema = z.object({
  id: shortText, name: shortText, regency: shortText, province: shortText,
  latitude: latitude.optional(), longitude: longitude.optional(),
});

const localLoopSchema = z.object({
  items: z.array(z.object({
    id: z.number().int().positive().safe(), title: shortText, category: shortText.nullish(),
    location: shortText.nullish(), description: z.string().max(10000).nullish(),
    status: shortText, event_format: z.enum(['in_person', 'online']),
    starts_at: timestamp, ends_at: timestamp,
  })).max(500),
});

const parkirInSchema = z.object({
  source: z.literal('ParkirIn'), version: z.literal('v1'),
  data: z.array(z.object({
    zoneId: shortText, name: shortText, lat: latitude, lng: longitude,
    totalSlots: z.number().int().nonnegative().safe(), freeSlots: z.number().int().nonnegative().safe(),
    tariffPerHour: z.number().int().nonnegative().safe(), currency: z.literal('IDR'), updatedAt: timestamp,
  }).refine(zone => zone.freeSlots <= zone.totalSlots)).max(200),
});

export const sources = {
  localLoop: { name: 'LocalLoop', docs: 'https://localloop.stei.fun/api/docs' },
  parkirIn: { name: 'ParkirIn', docs: 'https://sebatskuy.stei.site/api/docs/' },
};

const radiusKm = 2;
const normal = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const demoMarker = /\b(?:test|tes|dummy|simulasi|demo)\b/i;

function sameLocality(location, destination) {
  if (!location) return false;
  const [regency, province, ...extra] = normal(location).split(',').map(part => part.trim());
  const exact = normal(destination.regency);
  const cityAlias = exact.startsWith('kota ') && regency === exact.slice(5);
  return (regency === exact || cityAlias) && province === normal(destination.province) && extra.length === 0;
}

export async function localLoopEvents(read, destination, now) {
  const url = new URL('https://localloop.stei.fun/api/events');
  url.searchParams.set('location', destination.regency.replace(/^kota /i, ''));
  url.searchParams.set('event_format', 'in_person');
  const { items } = await read(url, localLoopSchema);
  const matching = items.filter(item => item.status === 'published' && item.event_format === 'in_person'
    && sameLocality(item.location, destination) && Date.parse(item.ends_at) > Date.parse(item.starts_at))
    .map(item => {
      const isSample = demoMarker.test(item.title) || demoMarker.test(item.description ?? '');
      const phase = now >= Date.parse(item.ends_at) ? 'past' : now >= Date.parse(item.starts_at) ? 'ongoing' : 'upcoming';
      return {
        id: item.id, title: item.title, category: item.category ?? null, location: item.location,
        startsAt: item.starts_at, endsAt: item.ends_at, phase, isSample,
      };
    });
  const active = matching.filter(item => item.phase !== 'past' && !item.isSample)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const archive = matching.filter(item => item.phase === 'past' || item.isSample)
    .sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt));
  return { active: active.slice(0, 5), archive: archive.slice(0, 2) };
}

export async function nearbyParking(read, destination) {
  const { latitude, longitude } = destination;
  if (latitude === undefined || longitude === undefined) return null;
  const url = new URL('https://sebatskuy.stei.site/api/public/availability');
  url.searchParams.set('near', latitude + ',' + longitude);
  url.searchParams.set('radiusKm', String(radiusKm));
  const { data } = await read(url, parkirInSchema);
  return data.map(zone => ({
    id: zone.zoneId, name: zone.name, latitude: zone.lat, longitude: zone.lng,
    totalSlots: zone.totalSlots, freeSlots: zone.freeSlots, tariffPerHour: zone.tariffPerHour,
    updatedAt: zone.updatedAt, distanceKm: distance(latitude, longitude, zone.lat, zone.lng),
  })).filter(zone => zone.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 3)
    .map(zone => ({ ...zone, distanceKm: Math.round(zone.distanceKm * 100) / 100 }));
}

function distance(lat, lon, targetLat, targetLon) {
  const radians = degrees => degrees * Math.PI / 180;
  const angle = Math.sin(radians(targetLat - lat) / 2) ** 2
    + Math.cos(radians(lat)) * Math.cos(radians(targetLat)) * Math.sin(radians(targetLon - lon) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, angle)));
}

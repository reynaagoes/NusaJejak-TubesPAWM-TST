export const productionCultureOrigin = 'https://nusajejak.stei.site';

/** Accept an origin or the legacy base with an /api suffix. */
export function cultureBase(configured = '') {
  const value = configured.trim() || productionCultureOrigin;
  if (!/^https?:\/\//i.test(value)) throw new Error('URL API tidak valid.');
  const base = new URL(value);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    throw new Error('URL API tidak valid.');
  }
  return base.href.replace(/\/+$/, '').replace(/(?:\/api)+$/i, '') + '/api';
}

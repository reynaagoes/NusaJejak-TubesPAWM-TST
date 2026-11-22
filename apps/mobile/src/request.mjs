/** @param {string} baseUrl @param {string} path @param {RequestInit} options */
export async function request(baseUrl, path, options = {}) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error('URL API tidak valid.');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('URL API tidak valid.');
  }
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    throw new Error('Path API tidak valid.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url.href.replace(/\/+$/, '') + path, { ...options, signal: controller.signal })
      .catch(() => {
        throw new Error(controller.signal.aborted
          ? 'Waktu permintaan habis. Coba lagi.'
          : 'API tidak dapat dijangkau. Periksa koneksi dan alamat server.');
      });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof body?.error === 'string' ? body.error : `HTTP ${response.status}`);
    if (body === null) throw new Error('Respons API tidak valid.');
    return body;
  } finally {
    clearTimeout(timer);
  }
}

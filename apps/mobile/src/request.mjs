export class ApiError extends Error {
  /** @param {string} message @param {number} status */
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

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
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  options.signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 10000);
  try {
    const response = await fetch(url.href.replace(/\/+$/, '') + path, { ...options, signal: controller.signal })
      .catch(() => {
        if (controller.signal.aborted) throw interruption();
        throw new Error('API tidak dapat dijangkau. Periksa koneksi dan alamat server.');
      });
    const body = await response.json().catch(() => null);
    if (controller.signal.aborted) throw interruption();
    if (!response.ok) throw new ApiError(typeof body?.error === 'string' ? body.error : `HTTP ${response.status}`, response.status);
    if (body === null) throw new Error('Respons API tidak valid.');
    return body;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }

  function interruption() {
    return new Error(options.signal?.aborted ? 'Permintaan dibatalkan.' : 'Waktu permintaan habis. Coba lagi.');
  }
}

import { Platform } from 'react-native';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
const base = process.env.EXPO_PUBLIC_CULTURE_API_URL || `http://${localHost}:3000/api`;

/** @param {string} baseUrl @param {string} path @param {RequestInit} options */
export async function request(baseUrl, path, options = {}) {
  const url = new URL(baseUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('URL API tidak valid.');
  }
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    throw new Error('Path API tidak valid.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(baseUrl.replace(/\/+$/, '') + path, { ...options, signal: controller.signal });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof body?.error === 'string' ? body.error : `HTTP ${response.status}`);
    if (body === null) throw new Error('Respons API tidak valid.');
    return body;
  } finally {
    clearTimeout(timer);
  }
}

export const ApiService = {
  login: (email, password) => request(base, '/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  }),
  destinations: () => request(base, '/destinations'),
  destination: (id) => request(base, '/destinations/' + encodeURIComponent(id)),
  events: () => request(base, '/events?upcoming=true'),
  register: (id, token, input) => request(base, '/events/' + encodeURIComponent(id) + '/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(input),
  }),
};

import { cultureBase } from './cultureBase.mjs';
import { request } from './request.mjs';

export function cultureApiBase() {
  let base;
  try {
    base = cultureBase(process.env.EXPO_PUBLIC_CULTURE_API_URL);
  } catch {
    throw new Error('URL API tidak valid.');
  }
  return base;
}

async function culture(path, options) {
  return request(cultureApiBase(), path, options);
}

const authorization = (token) => ({ Authorization: 'Bearer ' + token });

export const ApiService = {
  login: (email, password) => culture('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  }),
  signUp: (input) => culture('/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }),
  session: (token, signal) => culture('/auth/session', { headers: authorization(token), signal }),
  logout: (token) => culture('/auth/session', { method: 'DELETE', headers: authorization(token) }),
  forgotPassword: (email) => culture('/auth/forgot-password', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }),
  }),
  resetPassword: (input) => culture('/auth/reset-password', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }),
  destinations: (signal) => culture('/destinations', { signal }),
  destination: (id, signal) => culture('/destinations/' + encodeURIComponent(id), { signal }),
  journey: (id, signal) => {
    const base = process.env.EXPO_PUBLIC_JOURNEY_API_URL?.trim();
    if (!base) throw new Error('Layanan perencana belum dikonfigurasi.');
    return request(base, '/api/journeys/' + encodeURIComponent(id), { signal });
  },
  events: (signal) => culture('/events?upcoming=true', { signal }),
  event: (id, signal) => culture('/events/' + encodeURIComponent(id), { signal }),
  register: (id, token, input) => culture('/events/' + encodeURIComponent(id) + '/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...authorization(token) },
    body: JSON.stringify(input),
  }),
  eventParticipants: (id, token, signal) => culture('/events/' + encodeURIComponent(id) + '/participants', {
    ...(token ? { headers: authorization(token) } : {}), signal,
  }),
  rateParticipant: (eventId, token, input) => culture('/events/' + encodeURIComponent(eventId) + '/ratings', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...authorization(token) },
    body: JSON.stringify(input),
  }),
  profile: (token, signal) => culture('/profile', { headers: authorization(token), signal }),
  updateProfile: (token, input) => culture('/profile', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', ...authorization(token) },
    body: JSON.stringify(input),
  }),
  userProfile: (id, signal) => culture('/users/' + encodeURIComponent(id), { signal }),
  subscribePlus: (token) => culture('/subscriptions/plus', {
    method: 'POST', headers: authorization(token),
  }),
  cancelPlus: (token) => culture('/subscriptions/plus', {
    method: 'DELETE', headers: authorization(token),
  }),
};

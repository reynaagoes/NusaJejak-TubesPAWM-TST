import { Platform } from 'react-native';
import { request } from './request.mjs';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const base = process.env.EXPO_PUBLIC_CULTURE_API_URL?.trim() || `http://${localHost}:3000/api`;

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

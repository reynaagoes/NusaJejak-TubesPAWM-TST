import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { ApiService } from '../src/ApiService.js';
import { cultureBase } from '../src/cultureBase.mjs';
import { request } from '../src/request.mjs';

const origin = 'https://nusajejak.stei.site';
const originalFetch = globalThis.fetch;
const originalJourneyUrl = process.env.EXPO_PUBLIC_JOURNEY_API_URL;
afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalJourneyUrl === undefined) delete process.env.EXPO_PUBLIC_JOURNEY_API_URL;
  else process.env.EXPO_PUBLIC_JOURNEY_API_URL = originalJourneyUrl;
  jest.useRealTimers();
});

describe('Culture API configuration', () => {
  test.each(['', origin, origin + '/', ' ' + origin + '/api/ ', origin + '/api/api'])(
    'uses one /api prefix for %s',
    async (configured) => {
      globalThis.fetch = jest.fn(async () => Response.json({ items: [] }));
      await expect(request(cultureBase(configured), '/events')).resolves.toEqual({ items: [] });
      expect(globalThis.fetch).toHaveBeenCalledWith(origin + '/api/events', expect.any(Object));
    },
  );

  test('preserves an explicit development endpoint', () => {
    expect(cultureBase('http://10.0.2.2:3000/api/')).toBe('http://10.0.2.2:3000/api');
  });

  test.each(['file:///api', origin + '?q=1', origin + '#api', 'bad URL'])(
    'rejects invalid configuration %s', value => expect(() => cultureBase(value)).toThrow(),
  );

  test('surfaces server errors', async () => {
    globalThis.fetch = jest.fn(async () => Response.json({ error: 'Kuota penuh' }, { status: 409 }));
    await expect(request(cultureBase(), '/events/demo/register')).rejects.toThrow('Kuota penuh');
  });

  test('calls forgot-password and reset-password endpoints', async () => {
    globalThis.fetch = jest.fn(async () => Response.json({ message: 'OK', debugToken: 'abc123' }));
    await expect(ApiService.forgotPassword('user@example.test')).resolves.toEqual({ message: 'OK', debugToken: 'abc123' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      origin + '/api/auth/forgot-password',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'user@example.test' }) }),
    );
    await expect(ApiService.resetPassword({ email: 'user@example.test', token: 'abc123', newPassword: 'new-password-8' }))
      .resolves.toEqual({ message: 'OK', debugToken: 'abc123' });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      origin + '/api/auth/reset-password',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  test('calls social trust, participant rating, and NusaJejak+ endpoints', async () => {
    globalThis.fetch = jest.fn(async () => Response.json({ ok: true }));
    await expect(ApiService.eventParticipants('demo-tari', 'tok')).resolves.toEqual({ ok: true });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      origin + '/api/events/demo-tari/participants',
      expect.objectContaining({ headers: { Authorization: 'Bearer tok' } }),
    );
    await expect(ApiService.rateParticipant('demo-tari', 'tok', { targetUserId: 'u_123', score: 5 })).resolves.toEqual({ ok: true });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      origin + '/api/events/demo-tari/ratings',
      expect.objectContaining({ method: 'POST' }),
    );
    await expect(ApiService.profile('tok')).resolves.toEqual({ ok: true });
    await expect(ApiService.updateProfile('tok', { bio: 'Halo' })).resolves.toEqual({ ok: true });
    await expect(ApiService.userProfile('u_123')).resolves.toEqual({ ok: true });
    await expect(ApiService.subscribePlus('tok')).resolves.toEqual({ ok: true });
    await expect(ApiService.cancelPlus('tok')).resolves.toEqual({ ok: true });
  });
});

describe('Rangkai Jejak Journey API client', () => {
  test('throws a clear message when EXPO_PUBLIC_JOURNEY_API_URL is unset', () => {
    delete process.env.EXPO_PUBLIC_JOURNEY_API_URL;
    expect(() => ApiService.journey('ubud')).toThrow('Layanan perencana belum dikonfigurasi.');
  });

  test('requests the SET H journey composition payload for a destination', async () => {
    process.env.EXPO_PUBLIC_JOURNEY_API_URL = 'http://127.0.0.1:39021';
    const payload = {
      destinationId: 'ubud',
      partners: {
        senandikaSunyi: { name: 'Senandika Sunyi', docs: 'https://senandika-sunyi.stei.site/api/docs', status: 'available', data: [] },
        nex: { name: 'NEX · LangkahBelajar', docs: 'https://nex.stei.site/api/docs', status: 'unavailable', data: null },
      },
    };
    globalThis.fetch = jest.fn(async () => Response.json(payload));
    await expect(ApiService.journey('ubud')).resolves.toEqual(payload);
    expect(globalThis.fetch).toHaveBeenCalledWith('http://127.0.0.1:39021/api/journeys/ubud', expect.any(Object));
  });
});

describe('Culture request cancellation', () => {
  function waitForAbort(_url, { signal }) {
    return new Promise((_, reject) => {
      if (signal.aborted) reject(new Error('Aborted'));
      else signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
    });
  }

  test('times out when fetch stalls', async () => {
    jest.useFakeTimers();
    globalThis.fetch = waitForAbort;
    const assertion = expect(request(cultureBase(), '/destinations')).rejects.toThrow('Waktu permintaan habis');
    await jest.advanceTimersByTimeAsync(10000);
    await assertion;
    expect(jest.getTimerCount()).toBe(0);
  });

  test('cancels when the caller aborts', async () => {
    globalThis.fetch = waitForAbort;
    const controller = new AbortController();
    const assertion = expect(request(cultureBase(), '/events', { signal: controller.signal })).rejects.toThrow('dibatalkan');
    controller.abort();
    await assertion;
  });

  test('times out during body parsing', async () => {
    jest.useFakeTimers();
    globalThis.fetch = async (url, options) => ({ ok: true, json: () => waitForAbort(url, options) });
    const assertion = expect(request(cultureBase(), '/events')).rejects.toThrow('Waktu permintaan habis');
    await jest.advanceTimersByTimeAsync(10000);
    await assertion;
  });
});

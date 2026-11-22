import { request } from './request.mjs';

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

export const groupOneApi = createPartnerAdapter(process.env.EXPO_PUBLIC_GROUP_1_API_URL);
export const groupTwoApi = createPartnerAdapter(process.env.EXPO_PUBLIC_GROUP_2_API_URL);

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';

const envKeys = [
  'EXPO_PUBLIC_SENANDIKA_API_URL',
  'EXPO_PUBLIC_NEX_API_URL',
  'EXPO_PUBLIC_GROUP_1_API_URL',
  'EXPO_PUBLIC_GROUP_2_API_URL',
];

const senandikaFixture = [
  {
    slug: 'demo-rumah-tenun',
    title: 'Rumah Tenun Tegal',
    category: 'Culture',
    latitude: -8.52,
    longitude: 115.27,
    review: 'Contoh kunjungan ke studio tenun keluarga untuk melihat proses pewarnaan benang.',
    cost: 'Rp25.000 per orang',
    access: 'Jalan kaki dari jalan desa.',
    etiquette: 'Minta izin sebelum memotret.',
    checked_on: '2026-12-08',
    published_at: '2026-12-08T16:38:38Z',
    rating_average: null,
    rating_count: 0,
    like_count: 0,
  },
];

const nexFixture = {
  skills: [
    { code: 'INSTRUCTIONS', maxLevel: 2 },
    { code: 'ENGAGEMENT', maxLevel: 1 },
    { code: 'READING', maxLevel: 3 },
  ],
};

test('SET H partner adapters validate Senandika Sunyi and NEX LangkahBelajar fixture contracts independently', async (t) => {
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    assert.equal(req.method, 'GET');
    switch (req.url) {
      case '/senandika/api/destinations?limit=1':
        return res.end(JSON.stringify(senandikaFixture));
      case '/senandika/bad-shape':
        return res.end(JSON.stringify([{ slug: 'broken' }]));
      case '/nex/api/partner/skills':
        return res.end(JSON.stringify(nexFixture));
      case '/nex/bad-skill':
        return res.end(JSON.stringify({ skills: [{ code: 'UNKNOWN', maxLevel: 2 }] }));
      case '/nex/invalid-json':
        return res.end('{');
      case '/nex/unavailable':
        res.statusCode = 503;
        return res.end(JSON.stringify({ error: 'Fixture unavailable' }));
      default:
        res.statusCode = 404;
        return res.end('{}');
    }
  });
  server.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const saved = envKeys.map(key => process.env[key]);
  t.after(() => {
    for (const [index, key] of envKeys.entries()) {
      if (saved[index] === undefined) delete process.env[key];
      else process.env[key] = saved[index];
    }
  });
  for (const key of envKeys) delete process.env[key];
  process.env.EXPO_PUBLIC_NEX_API_URL = '   ';
  const missing = await import('../src/partnerApis.ts?missing');
  assert.equal(missing.senandikaSunyiApi.configured, false);
  assert.equal(missing.nexApi.configured, false);
  await assert.rejects(missing.senandikaSunyiApi.get('/api/destinations', missing.decodeSenandikaDestinations), /belum dikonfigurasi/);

  process.env.EXPO_PUBLIC_SENANDIKA_API_URL = base + '/senandika/';
  process.env.EXPO_PUBLIC_NEX_API_URL = base + '/nex';
  const {
    senandikaSunyiApi,
    nexApi,
    decodeSenandikaDestinations,
    decodeNexSkills,
  } = await import('../src/partnerApis.ts?configured');
  assert.equal(senandikaSunyiApi.configured, true);
  assert.equal(nexApi.configured, true);

  const spots = await senandikaSunyiApi.get('/api/destinations?limit=1', decodeSenandikaDestinations);
  assert.equal(spots.length, 1);
  assert.equal(spots[0].slug, 'demo-rumah-tenun');
  assert.equal(spots[0].latitude, -8.52);

  const skills = await nexApi.get('/api/partner/skills', decodeNexSkills);
  assert.deepEqual(skills, nexFixture.skills);

  await assert.rejects(senandikaSunyiApi.get('/bad-shape', decodeSenandikaDestinations), /Field destinasi Senandika Sunyi/);
  await assert.rejects(nexApi.get('/bad-skill', decodeNexSkills), /Kode atau tahap skill NEX/);
  await assert.rejects(nexApi.get('/invalid-json', decodeNexSkills), /Respons API tidak valid/);
  await assert.rejects(nexApi.get('/unavailable', decodeNexSkills), /Fixture unavailable/);
  await assert.rejects(nexApi.get('/missing', decodeNexSkills), /HTTP 404/);
  await assert.rejects(nexApi.get('//external.invalid/api/partner/skills', decodeNexSkills), /Path API tidak valid/);
});

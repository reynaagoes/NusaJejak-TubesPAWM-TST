import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';

const groupOne = 'EXPO_PUBLIC_GROUP_1_API_URL';
const groupTwo = 'EXPO_PUBLIC_GROUP_2_API_URL';

function decode(payload) {
  assert.ok(Array.isArray(payload?.items), 'Invalid fixture shape');
  assert.ok(payload.items.every(item => typeof item?.id === 'string'), 'Invalid fixture item');
  return payload.items;
}

test('partner adapters validate local fixture contracts independently', async (t) => {
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    assert.equal(req.method, 'GET');
    switch (req.url) {
      case '/one/catalog?limit=1':
        return res.end(JSON.stringify({ items: [{ id: 'fixture' }] }));
      case '/two/catalog':
        return res.end(JSON.stringify({ items: [] }));
      case '/two/bad-shape':
        return res.end(JSON.stringify({ items: [null] }));
      case '/two/invalid-json':
        return res.end('{');
      case '/two/unavailable':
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
  const saved = [process.env[groupOne], process.env[groupTwo]];
  t.after(() => {
    for (const [index, key] of [groupOne, groupTwo].entries()) {
      if (saved[index] === undefined) delete process.env[key];
      else process.env[key] = saved[index];
    }
  });
  delete process.env[groupOne];
  process.env[groupTwo] = '   ';
  const missing = await import('../src/partnerApis.ts?missing');
  assert.equal(missing.groupOneApi.configured, false);
  assert.equal(missing.groupTwoApi.configured, false);
  await assert.rejects(missing.groupOneApi.get('/catalog', decode), /belum dikonfigurasi/);

  process.env[groupOne] = base + '/one/';
  process.env[groupTwo] = base + '/two';
  const { groupOneApi, groupTwoApi } = await import('../src/partnerApis.ts?configured');
  assert.equal(groupOneApi.configured, true);
  assert.equal(groupTwoApi.configured, true);
  assert.deepEqual(await groupOneApi.get('/catalog?limit=1', decode), [{ id: 'fixture' }]);
  assert.deepEqual(await groupTwoApi.get('/catalog', decode), []);
  await assert.rejects(groupTwoApi.get('/bad-shape', decode), /Invalid fixture item/);
  await assert.rejects(groupTwoApi.get('/invalid-json', decode), /Respons API tidak valid/);
  await assert.rejects(groupTwoApi.get('/unavailable', decode), /Fixture unavailable/);
  await assert.rejects(groupTwoApi.get('/missing', decode), /HTTP 404/);
  await assert.rejects(groupTwoApi.get('//external.invalid/catalog', decode), /Path API tidak valid/);
});

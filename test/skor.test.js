import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { start } from './fake-upstash.js';
import { validasi } from '../lib/validasi.js';

const PORT = 6390 + Math.floor(Math.random() * 100);
let redisProc, srv, api;
const ok = { id: 'perangkat-abc12345', name: 'Ashraf', score: 15000, correct: 18, total: 20, at: 1766300000000 };

before(async () => {
  redisProc = spawn('redis-server', ['--port', String(PORT), '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 400));
  srv = await start(PORT, 'rahasia');
  process.env.KV_REST_API_URL = `http://127.0.0.1:${srv.address().port}`;
  process.env.KV_REST_API_TOKEN = 'rahasia';
  process.env.SKOR_ADMIN_SECRET = 'kode-panitia';
  api = await import('../api/skor.js');
});
after(() => { srv?.close(); redisProc?.kill(); });

const post = b => api.POST(new Request('http://x/api/skor', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }));
const get = async () => (await api.GET(new Request('http://x/api/skor'))).json();

test('validasi menolak body yang salah', () => {
  assert.ok(validasi(ok).ok);
  const bad = [
    null, [], 'x', {},
    { ...ok, total: 10 }, { ...ok, correct: 21 }, { ...ok, correct: -1 }, { ...ok, correct: 1.5 },
    { ...ok, score: 22001 }, { ...ok, score: -5 }, { ...ok, score: '15000' },
    { ...ok, name: '' }, { ...ok, name: '   ' }, { ...ok, name: 'a'.repeat(31) }, { ...ok, name: '<b>hai</b>' }, { ...ok, name: 'a &amp; b' }, { ...ok, name: 7 },
    { ...ok, id: 'x' }, { ...ok, id: 'ada spasi di sini' }, { ...ok, extra: 1 },
    { ...ok, score: 20000, correct: 5 }, { ...ok, score: 100, correct: 5 },
  ];
  for (const b of bad) assert.equal(validasi(b).ok, false, JSON.stringify(b));
  assert.equal(validasi({ ...ok, name: '  Nama Tiga Puluh Karakter Pas!' .slice(0, 32) }).ok, true);
});

test('POST menolak body tidak valid dengan 400', async () => {
  assert.equal((await post('bukan json')).status, 400);
  assert.equal((await post({ ...ok, total: 19 })).status, 400);
  assert.equal((await post({ ...ok, name: '<script>' })).status, 400);
});

test('hanya skor terbaik per id yang disimpan, GET urut dari tertinggi', async () => {
  let r = await post(ok); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { saved: true, best: 15000 });
  r = await post({ ...ok, score: 12000, correct: 15, name: 'Ganti' }); assert.deepEqual(await r.json(), { saved: false, best: 15000 });
  r = await post({ ...ok, id: 'perangkat-lain-999', name: 'Budi', score: 16000, correct: 19 }); assert.equal((await r.json()).saved, true);
  r = await post({ ...ok, score: 17000, correct: 20, name: '  Ashraf Z  ' }); assert.deepEqual(await r.json(), { saved: true, best: 17000 });
  const rows = await get();
  assert.deepEqual(rows.map(x => [x.name, x.score]), [['Ashraf Z', 17000], ['Budi', 16000]]);
  assert.deepEqual(Object.keys(rows[0]).sort(), ['at', 'correct', 'id', 'name', 'score', 'total']);
});

test('GET paling banyak 50 entri', async () => {
  await Promise.all(Array.from({ length: 60 }, (_, i) => post({ ...ok, id: `massal-${String(i).padStart(4, '0')}`, name: 'P' + i, score: 600 + i, correct: 1 })));
  const rows = await get();
  assert.equal(rows.length, 50);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].score >= rows[i].score);
});

test('DELETE butuh kode panitia', async () => {
  const del = h => api.DELETE(new Request('http://x/api/skor', { method: 'DELETE', headers: h }));
  assert.equal((await del({})).status, 401);
  assert.equal((await del({ authorization: 'Bearer salah' })).status, 401);
  assert.equal((await del({ authorization: 'Bearer kode-panitia' })).status, 200);
  assert.deepEqual(await get(), []);
});

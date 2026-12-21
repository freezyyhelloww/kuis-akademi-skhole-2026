// Papan skor bersama Kuis Pencerdasan Angkatan Skhole.
//
//   GET    /api/skor  -> [{id, name, score, correct, total, at}], maks. 50, skor tertinggi dulu
//   POST   /api/skor  <- {id, name, score, correct, total, at}; disimpan hanya kalau lebih tinggi
//                        dari skor terbaik id yang sama
//   DELETE /api/skor  -> kosongkan papan skor (panitia saja, header
//                        "Authorization: Bearer <SKOR_ADMIN_SECRET>")
//
// Data di Upstash Redis: sorted set `skor` (member = id, score = skor) dan
// hash `skor:info` (field = id, value = JSON detail).

import { timingSafeEqual } from 'node:crypto';
import { Redis } from '@upstash/redis';
import { validasi, LIMIT } from '../lib/validasi.js';

const KEY = 'skor';
const INFO = 'skor:info';

let redis = null;
function db() {
  if (!redis) {
    // Integrasi Upstash di Vercel Marketplace memakai nama KV_REST_API_*;
    // koneksi Upstash langsung memakai UPSTASH_REDIS_REST_*.
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) throw new Error('Upstash Redis belum tersambung ke proyek ini');
    redis = new Redis({ url, token });
  }
  return redis;
}

// Simpan hanya kalau skor baru lebih tinggi, dalam satu langkah atomik.
const SIMPAN_JIKA_LEBIH_TINGGI = `
local cur = redis.call('ZSCORE', KEYS[1], ARGV[1])
if cur and tonumber(cur) >= tonumber(ARGV[2]) then return tonumber(cur) end
redis.call('ZADD', KEYS[1], ARGV[2], ARGV[1])
redis.call('HSET', KEYS[2], ARGV[1], ARGV[3])
return -1`;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const gagal = (err) => {
  console.error(err);
  return json({ error: 'Papan skor sedang tidak tersedia' }, 503);
};

export async function GET() {
  try {
    const ids = await db().zrange(KEY, 0, LIMIT - 1, { rev: true });
    if (!ids.length) return json([]);
    const info = await db().hmget(INFO, ...ids);
    const rows = ids
      .map((id) => {
        const d = info?.[id];
        const o = typeof d === 'string' ? JSON.parse(d) : d;
        return o ? { id, name: o.name, score: o.score, correct: o.correct, total: o.total, at: o.at } : null;
      })
      .filter(Boolean);
    return json(rows);
  } catch (err) {
    return gagal(err);
  }
}

export async function POST(request) {
  let body;
  try {
    const text = await request.text();
    if (text.length > 2000) return json({ error: 'Body terlalu besar' }, 400);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Body harus JSON' }, 400);
  }
  const v = validasi(body);
  if (!v.ok) return json({ error: v.error }, 400);
  const e = v.entri;
  try {
    const res = await db().eval(
      SIMPAN_JIKA_LEBIH_TINGGI,
      [KEY, INFO],
      [e.id, String(e.score), JSON.stringify({ name: e.name, score: e.score, correct: e.correct, total: e.total, at: e.at })],
    );
    const lama = Number(res);
    return lama < 0 ? json({ saved: true, best: e.score }) : json({ saved: false, best: lama });
  } catch (err) {
    return gagal(err);
  }
}

export async function DELETE(request) {
  const secret = process.env.SKOR_ADMIN_SECRET;
  if (!secret) return json({ error: 'Reset belum diaktifkan (SKOR_ADMIN_SECRET belum diisi)' }, 403);
  const auth = request.headers.get('authorization') || '';
  const given = Buffer.from(auth.replace(/^Bearer\s+/i, ''));
  const want = Buffer.from(secret);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return json({ error: 'Kode panitia salah' }, 401);
  try {
    await db().del(KEY, INFO);
    return json({ reset: true });
  } catch (err) {
    return gagal(err);
  }
}

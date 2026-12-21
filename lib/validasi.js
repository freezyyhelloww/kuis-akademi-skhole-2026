// Validasi body POST /api/skor. Body selain bentuk ini ditolak dengan 400.

export const TOTAL = 20;
export const MAKS_PER_SOAL = 1100; // 600 + bonus kecepatan 400 + bonus streak 100
export const LIMIT = 50;

const KUNCI = ['at', 'correct', 'id', 'name', 'score', 'total'];
const bulat = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function validasi(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { ok: false, error: 'Body harus objek JSON' };
  const kunci = Object.keys(b).sort();
  if (kunci.join() !== KUNCI.join()) return { ok: false, error: `Body harus berisi tepat: ${KUNCI.join(', ')}` };

  const { id, name, score, correct, total, at } = b;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) return { ok: false, error: 'id tidak valid' };
  if (typeof name !== 'string') return { ok: false, error: 'name harus string' };
  const nama = name.trim();
  if (nama.length < 1 || nama.length > 30) return { ok: false, error: 'name harus 1 sampai 30 karakter' };
  if (/[<>]/.test(nama) || /&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(nama)) return { ok: false, error: 'name tidak boleh berisi HTML' };
  if (/[\u0000-\u001f\u007f]/.test(nama)) return { ok: false, error: 'name berisi karakter tidak sah' };
  if (total !== TOTAL) return { ok: false, error: `total harus ${TOTAL}` };
  if (!bulat(correct, 0, TOTAL)) return { ok: false, error: `correct harus 0 sampai ${TOTAL}` };
  if (!bulat(score, 0, TOTAL * MAKS_PER_SOAL)) return { ok: false, error: `score harus 0 sampai ${TOTAL * MAKS_PER_SOAL}` };
  // Tiap jawaban benar bernilai 600 sampai 1100 poin, jawaban salah 0.
  if (score < correct * 600 || score > correct * MAKS_PER_SOAL) return { ok: false, error: 'score tidak cocok dengan correct' };
  if (!bulat(at, 0, Number.MAX_SAFE_INTEGER)) return { ok: false, error: 'at harus timestamp (ms)' };

  return { ok: true, entri: { id, name: nama, score, correct, total, at } };
}

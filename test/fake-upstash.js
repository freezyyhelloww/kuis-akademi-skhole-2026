// Tiruan minimal REST API Upstash di atas redis-server lokal, khusus untuk tes.
import http from 'node:http';
import net from 'node:net';

function resp(port) {
  const sock = net.connect(port, '127.0.0.1');
  let buf = Buffer.alloc(0); const queue = [];
  sock.on('data', d => { buf = Buffer.concat([buf, d]); for (;;) { const r = parse(buf, 0); if (!r) break; buf = buf.subarray(r[1]); queue.shift()(r[0]); } });
  function parse(b, i) {
    const nl = b.indexOf('\r\n', i); if (nl < 0) return null;
    const t = String.fromCharCode(b[i]), line = b.toString('utf8', i + 1, nl), next = nl + 2;
    if (t === '+') return [line, next];
    if (t === '-') return [{ error: line }, next];
    if (t === ':') return [Number(line), next];
    if (t === '$') { const n = +line; if (n < 0) return [null, next]; if (b.length < next + n + 2) return null; return [b.toString('utf8', next, next + n), next + n + 2]; }
    if (t === '*') { const n = +line; if (n < 0) return [null, next]; const out = []; let p = next; for (let k = 0; k < n; k++) { const r = parse(b, p); if (!r) return null; out.push(r[0]); p = r[1]; } return [out, p]; }
    throw new Error('RESP ' + t);
  }
  return cmd => new Promise(res => { queue.push(res); sock.write(`*${cmd.length}\r\n` + cmd.map(a => { const s = String(a); return `$${Buffer.byteLength(s)}\r\n${s}\r\n`; }).join('')); });
}

export function start(redisPort, token) {
  const send = resp(redisPort);
  const enc = (v, b64) => Array.isArray(v) ? v.map(x => enc(x, b64)) : (b64 && typeof v === 'string' ? Buffer.from(v).toString('base64') : v);
  const wrap = (r, b64) => r && r.error ? { error: r.error } : { result: enc(r, b64) };
  const srv = http.createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c;
    if (req.headers.authorization !== 'Bearer ' + token) { res.writeHead(401); return res.end('{"error":"unauthorized"}'); }
    const b64 = req.headers['upstash-encoding'] === 'base64';
    const data = JSON.parse(body || '[]');
    let out;
    if (req.url.startsWith('/pipeline') || req.url.startsWith('/multi-exec')) out = await Promise.all(data.map(async c => wrap(await send(c), b64)));
    else out = wrap(await send(data), b64);
    res.writeHead(out.error ? 400 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

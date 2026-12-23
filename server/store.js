/* Where the orders are kept while the server sleeps or restarts: a Redis-style store (Render Key Value), a file, or only memory. */
const net = require('net'), tls = require('tls'), fs = require('fs');

/* one short connection per call: it can never be a stale one after a quiet night */
function redis(url, words, ms = 5000) {
  const u = new URL(url), port = +u.port || 6379, cmds = [];
  if (u.password) cmds.push(u.username && u.username !== 'default' ? ['AUTH', decodeURIComponent(u.username), decodeURIComponent(u.password)] : ['AUTH', decodeURIComponent(u.password)]);
  cmds.push(words);
  const pack = c => Buffer.concat([Buffer.from(`*${c.length}\r\n`), ...c.flatMap(w => { const b = Buffer.from(String(w)); return [Buffer.from(`$${b.length}\r\n`), b, Buffer.from('\r\n')]; })]);
  return new Promise((res, rej) => {
    const s = u.protocol === 'rediss:' ? tls.connect({ host: u.hostname, port, servername: u.hostname }) : net.connect({ host: u.hostname, port });
    let buf = Buffer.alloc(0), left = cmds.length, over = false;
    const end = (e, v) => { if (over) return; over = true; clearTimeout(t); s.destroy(); e ? rej(e) : res(v); }, t = setTimeout(() => end(Error('the store did not answer')), ms);
    s.on('error', end); s.on('close', () => end(Error('the store closed the connection')));
    s.on(u.protocol === 'rediss:' ? 'secureConnect' : 'connect', () => s.write(Buffer.concat(cmds.map(pack))));
    s.on('data', d => { buf = Buffer.concat([buf, d]);
      for (;;) {
        const at = buf.indexOf('\r\n'); if (at < 0) return; const kind = String.fromCharCode(buf[0]), head = buf.toString('utf8', 1, at); let v = head, next = at + 2;
        if (kind === '-') return end(Error('the store said: ' + head.slice(0, 80)));
        if (kind === '$') { const n = +head; if (n < 0) v = null; else { if (buf.length < next + n + 2) return; v = buf.toString('utf8', next, next + n); next += n + 2; } }
        buf = buf.subarray(next); if (!--left) return end(null, v);
      } });
  });
}

module.exports = env => {
  const key = env.STATE_KEY || 'courtyard-kitchen';
  if (env.REDIS_URL) return { kind: 'key value', load: async () => { const t = await redis(env.REDIS_URL, ['GET', key]); return t ? JSON.parse(t) : null; }, save: d => redis(env.REDIS_URL, ['SET', key, JSON.stringify(d)]) };
  if (env.STATE_FILE) return { kind: 'file', load: async () => fs.existsSync(env.STATE_FILE) ? JSON.parse(fs.readFileSync(env.STATE_FILE, 'utf8')) : null, save: async d => { fs.writeFileSync(env.STATE_FILE + '.new', JSON.stringify(d)); fs.renameSync(env.STATE_FILE + '.new', env.STATE_FILE); } };
  let m = null; return { kind: 'memory only', load: async () => m && JSON.parse(m), save: async d => { m = JSON.stringify(d); } };
};

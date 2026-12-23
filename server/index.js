/* The small server that lets every phone and tablet share the same orders.
   No packages: only what Node brings. Settings come from the environment, never from this repo:
     STAFF_OWNER, STAFF_KITCHEN, STAFF_COUNTER   the staff passwords (at least 10 characters; a login without one stays closed)
     SITE_ORIGIN    the website's address, e.g. https://example.com (several with commas)
     REDIS_URL      where orders are kept while the server sleeps (or STATE_FILE for a file on your own computer)
     STATE_KEY      the name the orders are saved under; two servers must not share one
     SERVE_SITE=1   also serve the website itself, for trying things out */
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib');
const makeStore = require('./store');
const SITE = path.join(__dirname, '..', 'site');
const makeLogic = () => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(SITE, 'data.js'), 'utf8'), { window: w }); return require('../site/logic.js')(w.CK_MENU, w.CK_NOTES, w.CK_TABLES); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const STAFF = { 'owner@mitahara.demo': ['OWNER', 'Owner', 'STAFF_OWNER'], 'kitchen@mitahara.demo': ['KITCHEN', 'Kitchen', 'STAFF_KITCHEN'], 'counter@mitahara.demo': ['COUNTER', 'Counter', 'STAFF_COUNTER'] };
const sha = x => crypto.createHash('sha256').update(String(x)).digest();
const HOLD = 25000, SHIFT = 16 * 3600000;

async function start(env = process.env, opt = {}) {
  const L = makeLogic(), store = opt.store || makeStore(env), origins = (env.SITE_ORIGIN || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
  const log = opt.quiet ? () => {} : (...a) => console.log(...a);
  /* a wrong start would replace saved orders with samples, so wait until the store answers */
  let saved; for (let i = 0; ; i++) { try { saved = await store.load(); break; } catch (e) { log('waiting for the order store:', e.message); if (i > 30) throw e; await new Promise(r => setTimeout(r, Math.min(5000, 300 * (i + 1)))); } }
  let S = L.clean(saved && saved.state); const sessions = new Map(saved && Array.isArray(saved.sessions) ? saved.sessions : []);
  if (!S) { S = L.seed(); S.resetAt = Date.now(); }
  L.freshen(S); L.prune(S);
  const boot = crypto.randomBytes(6).toString('hex'); let rev = 1;

  /* ---------- saving: finished before the phone hears "done" ---------- */
  let saving = null, again = false, late = 0;
  const persist = () => { if (saving) { again = true; return saving; } saving = (async () => { do { again = false; for (const [k, v] of sessions) if (v.until < Date.now()) sessions.delete(k); try { await store.save({ state: S, sessions: [...sessions] }); } catch (e) { log('could not save:', e.message); clearTimeout(late); late = setTimeout(persist, 5000); late.unref(); } } while (again); saving = null; })(); return saving; };

  /* ---------- screens waiting for news ---------- */
  const waiting = new Set(), wake = () => { for (const w of [...waiting]) w(); };
  const changed = () => { rev++; wake(); return persist(); };
  const tidy = setInterval(() => { const a = L.freshen(S), b = L.prune(S); if (a || b) changed(); for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, 10 * 60000); tidy.unref();

  /* ---------- limits, so one visitor can't flood the restaurant ---------- */
  const hits = new Map(), scale = opt.scale || 1;
  const over = (key, max, ms) => { const n = Date.now(); let h = hits.get(key); if (!h || h.until < n) hits.set(key, h = { n: 0, until: n + ms }); return ++h.n > max * scale; };
  /* Render sits behind a front that sets this header itself, so a visitor can't make it up */
  const ipOf = q => q.headers['cf-connecting-ip'] || q.socket.remoteAddress || '?';

  /* a request that is sent again after a bad connection gets its first answer, and is not done twice */
  const answers = new Map(), remember = (k, v) => { answers.set(k, v); if (answers.size > 2000) answers.delete(answers.keys().next().value); };

  const whoIs = q => {
    const gid = /^[A-Za-z0-9_-]{20,64}$/.test(q.headers['x-guest'] || '') ? sha(q.headers['x-guest']).toString('base64url') : '';
    const m = /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(q.headers.authorization || ''); if (!m) return { role: 'GUEST', gid };
    const s = sessions.get(sha(m[1]).toString('base64url')); return s && s.until > Date.now() ? { role: s.role, gid } : null;
  };
  const answer = who => ({ boot, rev, now: Date.now(), state: L.viewOf(S, who) });

  const send = (q, r, code, body) => {
    if (r.destroyed || r.writableEnded) return;
    let out = Buffer.from(JSON.stringify(body)); const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin, Accept-Encoding' };
    if (out.length > 900 && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) { out = zlib.gzipSync(out); h['Content-Encoding'] = 'gzip'; }
    r.writeHead(code, { ...h, 'Content-Length': out.length }); r.end(out);
  };
  const bodyOf = q => new Promise((res, rej) => { let n = 0; const l = []; q.on('data', d => { n += d.length; if (n > 40000) { rej(Object.assign(Error('big'), { code: 413 })); q.destroy(); } else l.push(d); }); q.on('end', () => { try { res(JSON.parse(Buffer.concat(l).toString('utf8') || '{}')); } catch { rej(Object.assign(Error('json'), { code: 400 })); } }); q.on('error', rej); });

  async function api(q, r, url) {
    const ip = ipOf(q), P = url.pathname;
    if (over('all:' + ip, 1500, 60000)) return send(q, r, 429, { error: 'Too many requests. Please wait a minute.' });
    if (P === '/api/health') return send(q, r, 200, { ok: true });
    if (P === '/api/login' && q.method === 'POST') {
      const b = await bodyOf(q), acc = Object.prototype.hasOwnProperty.call(STAFF, b.email) ? STAFF[b.email] : null, want = acc && env[acc[2]] || '', key = 'login:' + ip;
      const h = hits.get(key); if (h && h.until > Date.now() && h.n >= 10 * scale) return send(q, r, 429, { error: 'Too many wrong tries. Please wait 10 minutes.' });
      const right = crypto.timingSafeEqual(sha(b.password), sha(want)) && want.length >= 10;
      if (!right) { over(key, 10, 600000); await new Promise(x => setTimeout(x, opt.quiet ? 20 : 400)); return send(q, r, 401, { error: acc && want.length < 10 ? 'This login has not been switched on yet.' : 'That email and password don\'t match a staff account.' }); }
      const token = crypto.randomBytes(32).toString('base64url'); sessions.set(sha(token).toString('base64url'), { role: acc[0], until: Date.now() + SHIFT }); await persist();
      return send(q, r, 200, { token, role: acc[0], label: acc[1] });
    }
    const who = whoIs(q); if (!who) return send(q, r, 401, { error: 'Please log in again', code: 'login' });
    if (P === '/api/logout' && q.method === 'POST') { const m = /^Bearer (.+)$/.exec(q.headers.authorization || ''); if (m) { sessions.delete(sha(m[1]).toString('base64url')); wake(); await persist(); } return send(q, r, 200, { ok: true }); }
    if (P === '/api/state' && q.method === 'GET') {
      if (q.headers['x-since'] !== boot + '.' + rev) return send(q, r, 200, answer(who));
      if (waiting.size >= 600) return send(q, r, 503, { error: 'Busy' });
      /* hold the request until something changes; the screen asks again straight away */
      const since = rev; let done = false;
      const go = () => { if (done) return; done = true; clearTimeout(t); waiting.delete(go); const w = whoIs(q); if (!w) return send(q, r, 401, { error: 'Please log in again', code: 'login' }); send(q, r, 200, rev === since ? { boot, rev, same: true } : answer(w)); };
      const t = setTimeout(go, opt.hold || HOLD); waiting.add(go); r.on('close', () => { if (!done) { done = true; clearTimeout(t); waiting.delete(go); } }); return;
    }
    if (P === '/api/act' && q.method === 'POST') {
      const b = await bodyOf(q), aid = typeof b.aid === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(b.aid) ? b.aid : null; if (!aid) return send(q, r, 400, { error: 'That did not work. Please try again.' });
      if (who.role === 'GUEST' && !who.gid) return send(q, r, 400, { error: 'Please allow this site to save data, then try again.' });
      const k = who.role + who.gid + aid; if (answers.has(k)) return send(q, r, 200, { ...answers.get(k), ...answer(who) });
      if (who.role === 'GUEST' && over('act:' + ip, 240, 60000)) return send(q, r, 429, { error: 'Too many requests. Please wait a minute.' });
      if (b.a && b.a.t === 'place' && (over('place:' + ip, 60, 60000) || over('placeg:' + who.gid, 8, 60000))) return send(q, r, 429, { error: 'That is a lot of orders at once. Please wait a minute.' });
      const res = L.act(S, b.a, who); remember(k, { res });
      if (res.ok) await changed();
      return send(q, r, 200, { res, ...answer(who) });
    }
    send(q, r, 404, { error: 'Not found' });
  }

  function page(q, r, url) {
    if (url.pathname === '/config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); return r.end('window.CK_SERVER = location.origin;\n'); }
    let p; try { p = decodeURIComponent(url.pathname); } catch { p = '/404'; } if (p.endsWith('/')) p += 'index.html';
    let f = path.join(SITE, p), code = 200; if (!f.startsWith(SITE + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { f = path.join(SITE, '404.html'); code = 404; }
    r.writeHead(code, { 'Content-Type': (MIME[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }); fs.createReadStream(f).pipe(r);
  }

  const srv = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://x'), from = q.headers.origin;
    if (from && origins.includes(from)) { r.setHeader('Access-Control-Allow-Origin', from); r.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, x-guest, x-since'); r.setHeader('Access-Control-Allow-Methods', 'GET, POST'); r.setHeader('Access-Control-Max-Age', '86400'); }
    if (q.method === 'OPTIONS') { r.writeHead(204); return r.end(); }
    if (url.pathname.startsWith('/api/')) return api(q, r, url).catch(e => { if (!e.code) log('error:', e.message); send(q, r, Number.isInteger(e.code) ? e.code : 500, { error: 'That did not work. Please try again.' }); });
    if (env.SERVE_SITE === '1') return page(q, r, url);
    r.writeHead(404, { 'Content-Type': 'text/plain' }); r.end('Orders for Courtyard Kitchen');
  });
  srv.keepAliveTimeout = 65000;
  await new Promise(r => srv.listen(env.PORT || 0, opt.host || '0.0.0.0', r));
  const port = srv.address().port; log('ready on', port, '· store:', store.kind, '· logins on:', Object.values(STAFF).filter(a => (env[a[2]] || '').length >= 10).map(a => a[1]).join(', ') || 'none');
  const close = async () => { clearInterval(tidy); clearTimeout(late); wake(); await persist(); srv.closeAllConnections?.(); await new Promise(r => srv.close(r)); };
  return { port, url: `http://127.0.0.1:${port}/`, get state() { return S; }, change: fn => { fn(S); return changed(); }, sessions, waiting, close, L };
}
module.exports = start;
if (require.main === module) start().then(s => { for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => s.close().finally(() => process.exit(0))); }).catch(e => { console.error('could not start:', e.message); process.exit(1); });

{
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
/* the rules (prices, stock, order steps, who may do what) live in logic.js, which the server uses too */
const L = window.CKLogic, API = (window.CK_SERVER || '').replace(/\/$/, '');
const { slug, now, orderTotal, CLOSED, ACTIVE, dueOf, backOf, tookOf, owesRefund, BILL, dayStart, isToday, serveTimes, TABLES, ALLGROUPS, MAXP } = L;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const timeOf = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const ago = t => { const m = Math.max(0, Math.round((now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' hr ago' : Math.floor(m / 1440) + (m < 2880 ? ' day ago' : ' days ago'); };
const paidHow = o => o.pay === 'cash' ? 'Paid in cash' : 'Paid by QR';
const wantsBill = t => (S.asks || []).some(a => a.table === t && a.what === BILL);
const dishes = n => n + (n === 1 ? ' dish' : ' dishes');
/* the owner's day also keeps anything still open or unpaid, and what was served, paid or refunded today */
const inDay = o => isToday(o) || ACTIVE.includes(o.status) || dueOf(o) > 0 || owesRefund(o) || Math.max(o.t_SERVED || 0, o.paidAt || 0, o.refundedAt || 0) >= dayStart();
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const ICON = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  leaf: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 37C10 30 6 20 9 6c8 3 17 10 17 21 0 4-2 7-6 10z"/><path d="M20 37c4-8 4-17 0-27" fill="none" stroke="var(--bg)" stroke-width="1.6"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.5l1.3-6.6L2.5 9.3l6.6-.8z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.4l3.6 2.1-.8 1.3L11 13V6h2z"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/></svg>',
  bill: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4H6v16h8M11 12h10M17 8l4 4-4 4"/></svg>',
  table: '<svg viewBox="0 0 24 24"><path d="M3 9h18M5 9v11M19 9v11M9 4l1.5 2M14 3v3"/></svg>',
  spoon: '<svg viewBox="0 0 24 24"><path d="M8 3v7a2 2 0 01-4 0V3M6 12v9M17 3c-2.5 0-3.5 2.5-3.5 5s1 4 3.5 4 3.5-1.5 3.5-4S19.5 3 17 3zM17 12v9"/></svg>',
  tissue: '<svg viewBox="0 0 24 24"><path d="M3 11h18v9H3zM8 11c0-3 3-3 3-7 3 1 5 3 5 7"/></svg>',
  pack: '<svg viewBox="0 0 24 24"><path d="M5 9h14l-1 12H6zM9 9V6a3 3 0 016 0v3"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/></svg>',
};
const PALM = '<svg viewBox="0 0 220 200" aria-hidden="true"><g>' +
  [[-50, 120], [-30, 125], [-10, 128], [10, 125], [30, 118], [48, 108], [64, 96]].map(([a, l]) =>
    `<path transform="rotate(${a} 10 100)" d="M10 100 C ${10 + l * .4} 92, ${10 + l * .8} 96, ${10 + l} 100 C ${10 + l * .8} 104, ${10 + l * .4} 108, 10 100Z"/>`).join('') +
  '</g></svg>';
const HILLS = (h3 = true) => `<div class="hills" aria-hidden="true"><svg viewBox="0 0 1440 120" preserveAspectRatio="none">
  <path class="h1" d="M0 70 C 180 20 320 30 480 58 S 820 96 980 54 S 1300 20 1440 46 V120 H0Z"/>
  <path class="lines" d="M0 84 C 200 44 340 50 500 72 S 840 104 1000 70 S 1300 40 1440 62"/>
  <path class="h2" d="M0 92 C 220 60 380 70 560 86 S 900 110 1080 84 S 1320 66 1440 80 V120 H0Z"/>
  ${h3 ? '<path class="h3" d="M0 108 C 240 92 480 96 720 104 S 1200 112 1440 100 V120 H0Z"/>' : ''}</svg></div>`;

/* ================= menu data ================= */
let MENU, ITEMS, BY_ID, GROUPS, ALLCATS;
function buildMenu(E = {}) { ({ MENU, ITEMS, BY_ID, GROUPS, ALLCATS } = L.menuOf(E)); }
buildMenu();
const GICON = {
  'Mitahara specials': '<path d="M24 6l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L24 29.6l-9.3 4.9 1.8-10.3L9 16.9l10.4-1.5z"/>',
  'Starters': '<path d="M6 30h36M10 30l4-12h20l4 12"/><path d="M14 18c0-6 4-10 10-10s10 4 10 10"/><path d="M20 12l2-4M28 12l-2-4"/>',
  'Main course': '<path d="M6 22h36c0 10-8 16-18 16S6 32 6 22z"/><path d="M16 16c0-3 3-3 3-6M24 16c0-3 3-3 3-6M32 16c0-3 3-3 3-6"/>',
  'Breads & rice': '<ellipse cx="24" cy="26" rx="17" ry="10"/><path d="M15 24c3-2 6 2 9 0s6 2 9 0"/><circle cx="19" cy="29" r="1"/><circle cx="29" cy="28" r="1"/>',
  'Chinese': '<path d="M8 22h32l-4 16H12z"/><path d="M14 22c2-6 4-8 6-14M22 22c2-6 6-10 14-14"/>',
  'Snacks': '<path d="M10 36l14-26 14 26z"/><path d="M17 26h14M20 20h8"/>',
  'Drinks & desserts': '<path d="M14 8h20l-3 30H17z"/><path d="M15 18h18"/><path d="M28 8l6-5"/><circle cx="21" cy="26" r="1.5"/><circle cx="27" cy="31" r="1.5"/>',
};
const gIcon = g => `<svg class="gi" viewBox="0 0 48 48" aria-hidden="true">${GICON[g] || ''}</svg>`;

/* ================= store ================= */
/* with a server the orders are shared by every phone and tablet; without one they stay in this browser, shared by its tabs */
const KEY = API ? 'ck-courtyard-shared' : 'ck-courtyard-demo-v2';
let S;
const GKEY = KEY + '-guest', GUEST = ['cart', 'table', 'mine', 'last', 'qr', 'guest', 'cartNote', 'epoch', 'cid'];
/* saved data can be cut short or damaged; keep what is usable, so the site always opens */
const load = () => { try { return L.clean(JSON.parse(localStorage.getItem(KEY))); } catch { return null } };
const loadGuest = () => { for (const st of ['sessionStorage', 'localStorage']) try {
  const g = JSON.parse(window[st].getItem(GKEY)); if (!g || typeof g !== 'object') continue;
  g.cart = Array.isArray(g.cart) ? g.cart.filter(l => l && l.id && l.qty > 0) : []; if (!Array.isArray(g.mine)) g.mine = [];
  if (g.table && !TABLES.some(t => t.id === g.table)) g.table = null;
  return g;
} catch {} return null; };
let guestSig = '';
function save() {
  if (API) return saveGuest();
  const shared = { ...S }, g = {}; GUEST.forEach(k => { if (S[k] !== undefined) g[k] = S[k]; delete shared[k]; }); delete shared.locked;
  try { localStorage.setItem(KEY, JSON.stringify(shared)) } catch {}
  keepGuest(g);
}
const guestNow = () => { const g = {}; GUEST.forEach(k => { if (S[k] !== undefined) g[k] = S[k]; }); return g; };
/* cart, table and name belong to this phone. Saving them must not write the shared orders, which may be an older copy here */
const saveGuest = () => keepGuest(guestNow());
function keepGuest(g, again) {
  const sig = JSON.stringify(g); if (sig === guestSig && !again) return; guestSig = sig;
  try { sessionStorage.setItem(GKEY, sig) } catch {}
  /* another tab on this phone may have ordered too, so its orders are never dropped from the phone's memory */
  try { const w = JSON.parse(localStorage.getItem(GKEY)); if (w && w.epoch === g.epoch && Array.isArray(w.mine)) { g.mine = [...new Set([...w.mine, ...(g.mine || [])])]; g.last = g.last || w.last; } } catch {}
  try { localStorage.setItem(GKEY, JSON.stringify(g)) } catch {}
}
/* the table's QR scanned twice opens two tabs with the same cart: once one of them orders, the other follows that order.
   It writes only this phone's own data: the shared orders can still be an older copy here, and saving them would lose the new order */
function follow() {
  let w; try { w = API ? { mine: S.srvMine, epoch: S.epoch } : JSON.parse(localStorage.getItem(GKEY)); } catch {}
  if (!S.table || !w || w.epoch !== S.epoch || !Array.isArray(w.mine)) return false;
  const got = S.orders.filter(o => w.mine.includes(o.id) && !S.mine.includes(o.id) && o.table === S.table); if (!got.length) return false;
  got.forEach(o => {
    S.mine.push(o.id);
    if (!S.cid || o.cid !== S.cid) return;
    o.items.forEach(i => { const l = S.cart.find(x => x.id === i.id && x.variant === i.variant && x.choice === i.choice && (x.note || '').trim() === (i.note || '')); if (l) l.qty -= i.qty; });
    S.cart = S.cart.filter(l => l.qty > 0); S.cid = undefined;
  });
  /* track the newest order once the one on screen is finished */
  const cur = S.orders.find(o => o.id === S.last); if (!cur || CLOSED.includes(cur.status) || (cur.status === 'SERVED' && !dueOf(cur))) S.last = got[got.length - 1].id;
  keepGuest(guestNow()); return true;
}
S = load() || (API ? { orders: [], asks: [], edits: {}, stock: {}, out: {} } : L.seed());
{ const g = loadGuest(); if (g) { GUEST.forEach(k => { S[k] = g[k]; }); guestSig = JSON.stringify(g); } }
if (!S.cart) S.cart = [];
if (!API) L.freshen(S);
buildMenu(S.edits || {});
let menuSig = JSON.stringify(S.edits || {});
if (!S.mine) S.mine = [];
/* after a demo reset the order numbers start again, so forget this phone's old ones */
function checkEpoch() { if (API && (S.resetAt === undefined || S.epoch === undefined)) { S.epoch = S.resetAt; return; } if (S.epoch !== S.resetAt) { S.epoch = S.resetAt; S.mine = []; S.last = undefined; S.cart = []; } }
/* a dish renamed or repriced by the owner changes in a cart that already holds it */
function fixCart() { S.cart.forEach(l => { const it = BY_ID[l.id]; if (!it) return; l.name = it.name; let v = it.variants && it.variants.find(x => x.label === l.variant); if (it.variants && !v) { v = it.variants.find(x => x.price === l.price) || it.variants[0]; l.variant = v.label; } l.price = v ? v.price : it.price; }); }
checkEpoch(); fixCart(); follow();
save();
const bc = !API && 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
function pull() { if (API) return; const f = load(); if (!f) return; for (const k of ['orders', 'seq', 'out', 'edits', 'stock', 'asks', 'resetAt']) S[k] = f[k]; }
function commit() { save(); bc?.postMessage('sync'); renderCartbar(); refresh(); }
/* the owner changed the menu: rebuild it, and bring the cart's names and prices along */
function menuSync() { const sig = JSON.stringify(S.edits || {}); if (sig === menuSig) return false; menuSig = sig; buildMenu(S.edits || {}); fixCart(); return true; }
/* quiet: the first look at the orders, or a new login, is not news */
function sync(n = load(), quiet) { if (n) { const keep = Object.fromEntries(GUEST.map(k => [k, S[k]]));
  const before = new Set(S.orders.flatMap(o => [o.id + o.status, o.cancelReq ? o.id + 'REQ' + o.cancelReq.at : '', o.cancelReq && o.cancelReq.status === 'declined' ? o.id + 'DEC' : '', o.paid ? o.id + 'PAID' : '', o.id + 'ED' + o.edited, o.id]));
  const asksWere = S.asks || [], askedBefore = new Set(asksWere.map(a => a.id));
  S = Object.assign(n, keep); checkEpoch(); const followed = follow(), cartWas = cartTotal(); if (API) { S.mine = S.srvMine.slice(); saveGuest(); }
  if (!quiet && view === 'counter' && canSee('counter')) (S.asks || []).filter(a => !askedBefore.has(a.id)).forEach(a => { chime(); toast('Table ' + a.table.slice(1) + ': ' + a.what.toLowerCase()); });
  const menuChanged = menuSync();
  renderCartbar();
  if (sheetOpen() && $('#place')) { if (!S.cart.length) closeSheet(); else if (cartTotal() !== cartWas || menuChanged || followed) { drawCart(); if (cartTotal() !== cartWas) toast('A price changed. Please check your total.'); } }
  if (!quiet) news();
  function news() {
  const fresh = S.orders.filter(o => !before.has(o.id + o.status));
  if (view === 'kitchen' && canSee('kitchen')) { S.orders.filter(o => o.status === 'APPROVED' && !before.has(o.id)).forEach(o => { chime(); toast('New ticket for table ' + o.table.slice(1)); });
    S.orders.filter(o => o.edited && o.status === 'APPROVED' && !fresh.includes(o) && !before.has(o.id + 'ED' + o.edited)).forEach(o => { chime(); toast('Table ' + o.table.slice(1) + ' ticket was changed'); }); }
  if (view === 'counter' && canSee('counter')) S.orders.filter(o => o.status === 'APPROVED' && !before.has(o.id)).forEach(o => { chime(); toast('New order from table ' + o.table.slice(1)); });
  const reqNew = S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open' && !before.has(o.id + 'REQ' + o.cancelReq.at));
  if (ALLOW[view] && canSee(view)) reqNew.forEach(o => { chime(); toast('Table ' + o.table.slice(1) + ' asked to cancel ' + o.id); });
  const mine = S.orders.find(o => o.id === S.last);
  if (mine && mine.cancelReq && mine.cancelReq.status === 'declined' && !before.has(mine.id + 'DEC') && (view === 'menu' || view === 'track')) toast('The restaurant could not cancel your order');
  if (S.orders.some(o => (S.mine || []).includes(o.id) && o.paid && !CLOSED.includes(o.status) && !before.has(o.id + 'PAID')) && (view === 'menu' || view === 'track')) toast('Payment received. Thank you!');
  /* staff tapped Done on something this table asked for */
  else if (view === 'menu' || view === 'track') { const t = askTable(mine), gone = asksWere.filter(a => a.table === t && !(S.asks || []).some(b => b.id === a.id)); if (gone.length) toast(gone.some(a => a.what === BILL) ? 'Your bill is coming to the table' : 'The staff are on it'); }
  const lost = fresh.find(o => S.mine.includes(o.id) && CLOSED.includes(o.status));
  if (lost && (view === 'menu' || view === 'track')) toast('Order ' + lost.id + (lost.status === 'REJECTED' ? ' was not accepted' : ' was cancelled') + (view === 'menu' ? '. See Track order.' : ''));
  const mineNow = fresh.find(o => o.id === S.last && !CLOSED.includes(o.status));
  if (mineNow && (view === 'menu' || view === 'track')) { const f = FLOW.find(x => x[0] === mineNow.status); toast(f ? 'Your order: ' + f[1].toLowerCase() : 'Your order was updated'); try { navigator.vibrate && navigator.vibrate([10, 40, 10]); } catch {} if (mineNow.status === 'SERVED') setTimeout(confetti, 300); }
  if (view === 'kitchen' && canSee('kitchen')) fresh.filter(o => CLOSED.includes(o.status)).forEach(o => toast('Table ' + o.table.slice(1) + ' order was cancelled'));
  }
  if (menuChanged && view === 'menu') { const y = scrollY, q = $('#q'), typed = q && q.value, at = q && q === document.activeElement ? q.selectionStart : null;
    /* redrawn at once, so someone typing in the search keeps the word and the cursor */
    render(() => { const n = $('#q'); if (n && typed != null) { n.value = typed; if (at !== null) { n.focus({ preventScroll: true }); n.setSelectionRange(at, at); } } scrollTo(0, y); }, true); livePill(); } else refresh(); } }
bc && (bc.onmessage = () => sync());
addEventListener('pageshow', e => e.persisted && (API ? poll() : sync()));
addEventListener('storage', e => {
  if (API) return; if (e.key === KEY) return sync();
  if (e.key !== GKEY) return;
  if (follow()) { renderCartbar(); if (sheetOpen() && $('#place')) { if (S.cart.length) drawCart(); else closeSheet(); } refresh(); }
  /* two tabs that saved at the same moment: put back any order the other one missed */
  try { const w = JSON.parse(e.newValue); if (w && w.epoch === S.epoch && Array.isArray(w.mine) && S.mine.some(id => !w.mine.includes(id))) keepGuest(guestNow(), true); } catch {}
});

/* ================= doing things ================= */
/* every change goes through act(): the rules run here, or on the server when there is one.
   done runs after the screen is up to date, fail gets { error, code }, pre runs just before the new orders are shown */
function act(a, done, fail = r => toast(r.error), pre) {
  if (API) return void sendAct(a, done, fail, pre);
  pull();
  const r = L.act(S, a, { role: ALLOW[view] && staffUser ? staffUser.role : 'GUEST', free: true });
  if (r.ok && a.t === 'reset') { GUEST.forEach(k => { S[k] = undefined; }); S.cart = []; S.mine = []; S.table = null; S.epoch = S.resetAt; }
  menuSync(); if (r.ok) { pre && pre(r); commit(); } else { renderCartbar(); refresh(); }
  if (r.ok) done && done(r); else fail(r);
}

/* ================= the server ================= */
const srv = { boot: '', rev: 0, live: false, role: null, gen: 0, busy: 0, bad: 0, heard: 0, hid: 0 };
const roleNow = () => staffUser ? staffUser.role : 'GUEST', hasOrders = () => !API || (srv.live && srv.role === roleNow());
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join('');
/* this phone's own secret: the server uses it to know which orders are yours */
let gid = ''; if (API) { try { gid = localStorage.getItem(KEY + '-id') || ''; } catch {} if (!/^[a-z0-9]{32}$/.test(gid)) { gid = rnd(32); try { localStorage.setItem(KEY + '-id', gid); } catch {} } }
const wait = ms => new Promise(r => { srv.nudge = r; setTimeout(r, ms); });
async function ask(path, body, ms, extra, outer) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms), stop = () => c.abort(), tok = staffUser && staffUser.token; outer && outer.addEventListener('abort', stop);
  try {
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', cache: 'no-store', signal: c.signal, body: body && JSON.stringify(body), headers: { 'X-Guest': gid, ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...extra } });
    const d = await r.json().catch(() => null);
    if (r.status === 401 && d && d.code === 'login') { if (staffUser && staffUser.token === tok) { logOut(); toast('Please log in again'); } throw Object.assign(Error('login'), { said: 'Please log in again' }); }
    if (!r.ok || !d) throw Object.assign(Error('http ' + r.status), { said: r.status < 500 && d ? d.error : '' });
    return d;
  } finally { clearTimeout(t); outer && outer.removeEventListener('abort', stop); }
}
/* the newest orders from the server; an answer that is older than what is on screen is dropped */
function take(d) {
  srv.heard = Date.now(); srv.bad = 0; L.setSkew(d.now ? d.now - Date.now() : 0);
  if (d.same || (d.boot === srv.boot && d.rev < srv.rev && hasOrders())) return netBar();
  const first = !hasOrders(), { mine, ...st } = d.state;
  srv.boot = d.boot; srv.rev = d.rev; srv.live = true; srv.role = roleNow();
  if (!staffUser) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
  sync({ ...st, srvMine: mine }, first); netBar();
  if (first && ALLOW[view] && canSee(view)) render(null, true);
}
/* the same thing tapped twice is sent once, and a lost connection is tried again without doing it twice */
const flying = new Set();
async function sendAct(a, done, fail, pre) {
  const key = JSON.stringify(a), aid = rnd(20), t0 = Date.now(); if (flying.has(key)) return;
  flying.add(key); srv.busy++; document.body.classList.add('sending'); let d = null, err = null;
  const who = staffUser && staffUser.token;
  for (let n = 0; ; n++) {
    try { d = await ask('/api/act', { aid, a }, 80000); break; }
    catch (e) { err = e; if (e.said || Date.now() - t0 > 75000) break; srv.bad++; netBar(); await new Promise(r => setTimeout(r, 1200 + n * 600)); if ((staffUser && staffUser.token) !== who) break; }
  }
  flying.delete(key); srv.busy--; if (!srv.busy) document.body.classList.remove('sending');
  if (!d) return fail({ error: err.said || 'No connection to the restaurant. Please try again.', code: 'net' });
  if ((staffUser && staffUser.token) !== who) return;
  if (d.res.ok && pre) pre(d.res);
  take(d); if (d.res.ok) done && done(d.res); else fail(d.res);
}
/* one request waits at the server until something changes, then the next one starts */
let ctl = null;
async function poll() {
  const g = ++srv.gen; ctl && ctl.abort(); const c = ctl = new AbortController(); srv.nudge && srv.nudge();
  while (g === srv.gen) {
    /* a page nobody looks at lets the free server sleep; staff screens keep listening for half an hour */
    if (document.hidden && (!ALLOW[view] || !canSee(view) || Date.now() - srv.hid > 1800000)) { await wait(3600000); continue; }
    try {
      const d = await ask('/api/state', null, hasOrders() ? 45000 : 100000, hasOrders() ? { 'X-Since': srv.boot + '.' + srv.rev } : {}, c.signal);
      if (g !== srv.gen) return;
      if (srv.busy) { srv.heard = Date.now(); await wait(150); } else take(d);
    } catch (e) { if (g !== srv.gen) return; srv.bad++; netBar(); await wait(Math.min(15000, 700 * 2 ** Math.min(5, srv.bad)) * (.7 + Math.random() * .6)); }
  }
}
function netBar() {
  if (!API) return;
  let el = $('#netbar'); const off = !srv.live || srv.bad > 1, show = off && (view !== 'menu' || (sheetOpen() && !!$('#place')));
  if (!show) { el && el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'netbar'; el.setAttribute('role', 'status'); document.body.append(el); }
  const t = srv.live ? 'No connection. Trying again…' : 'Connecting to the restaurant. After a quiet spell this can take a minute.'; if (el.textContent !== t) el.textContent = t; el.classList.add('on');
}
if (API) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) { srv.hid = Date.now(); return; } if (Date.now() - srv.heard > 30000) poll(); else srv.nudge && srv.nudge(); });
  addEventListener('online', () => poll()); addEventListener('offline', () => { srv.bad = 2; netBar(); });
}

/* ================= toast ================= */
let tt;
function toast(t, undo) {
  const el = $('#toast'); el.textContent = t; el.classList.toggle('act', !!undo);
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.className = 'undo'; b.textContent = 'Undo'; b.addEventListener('click', () => { el.classList.remove('on', 'act'); clearTimeout(tt); undo(); }, { once: true }); el.append(' ', b);
    /* the message waits while Undo is in use */
    b.addEventListener('focus', () => clearTimeout(tt)); b.addEventListener('blur', () => { clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on', 'act'), 1500); }); }
  el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on', 'act'), undo ? 4500 : 2400);
}

/* ================= sheet ================= */
const sheet = $('#sheet');
/* finds the same button again after its part of the page was redrawn */
const keyOf = e => { if (!e || !e.dataset) return null; if (e.id) return '#' + CSS.escape(e.id);
  const k = ['cnt', 'tick', 'act', 'done', 'tb', 'ask', 'of', 'mine', 'me', 'ot', 'table'].find(k => e.dataset[k] !== undefined), box = e.closest('.table-cta') ? '.table-cta ' : e.closest('.tablebar') ? '.tablebar ' : '';
  return k ? `${box}[data-${k}="${CSS.escape(e.dataset[k])}"]` : null; };
let sheetDone = null, lastFocus = null, lastKey = null, closeT = 0, popWait = false;
function openSheet(html, after) {
  if (closeT) endClose();
  lastFocus = document.activeElement; lastKey = keyOf(lastFocus);
  const fresh = document.createElement('div'); fresh.id = 'sheetBody'; $('#sheetBody').replaceWith(fresh);
  fresh.innerHTML = html;
  sheet.hidden = false; sheet.classList.remove('closing'); $('.sheet-panel').scrollTop = 0;
  document.body.style.overflow = 'hidden';
  /* one history step per sheet, so the phone's Back button closes the sheet instead of leaving the page */
  if (!history.state?.sheet) history.pushState({ sheet: 1 }, '');
  after && after($('#sheetBody'));
  /* never take the cursor away from a field someone (or autofill) is already using */
  setTimeout(() => { if (!$('.sheet-panel').contains(document.activeElement) && !document.activeElement?.closest?.('#toast')) ($('#sheetBody [autofocus]') || $('.sheet-x')).focus({ preventScroll: true }); }, 60);
}
const sheetOpen = () => !sheet.hidden && !sheet.classList.contains('closing');
function closeSheet() {
  if (!sheetOpen()) return;
  sheet.classList.add('closing');
  if (history.state?.sheet) { popWait = true; history.back(); }
  let tries = 0;
  const end = () => { if (popWait && tries++ < 20) { closeT = setTimeout(end, 25); return; } endClose(); };
  closeT = setTimeout(end, reduced ? 0 : 300);
}
function endClose() {
  clearTimeout(closeT); closeT = 0; popWait = false;
  sheet.hidden = true; sheet.classList.remove('closing'); document.body.style.overflow = '';
  const p = $('.sheet-panel'); p.style.transform = p.style.transition = p.style.animation = '';
  lastFocus?.focus?.({ preventScroll: true });
  if (sheetDone) { const f = sheetDone; sheetDone = null; f(); }
  if (lastKey && sheet.hidden && (!document.activeElement || document.activeElement === document.body)) $(lastKey)?.focus({ preventScroll: true });
}
addEventListener('popstate', () => { if (popWait) { popWait = false; return; } if (sheetOpen() && !history.state?.sheet) closeSheet(); });
sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Tab' || sheet.hidden) return;
  const f = $$('.sheet-panel button, .sheet-panel input, .sheet-panel textarea, .sheet-panel [tabindex]').filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  /* Undo sits outside the sheet, so step through by hand while it shows */
  const un = $('#toast.act .undo'); if (un) { f.push(un); e.preventDefault(); const at = f.indexOf(document.activeElement); f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ================= stock ================= */
// level: in, low or out; qty: optional count that counts down as guests order
const stockOf = id => L.stockOf(S, id);
const isOut = id => stockOf(id).lv === 'out';
/* qty null takes the count away */
const setStock = (id, patch, done) => act({ t: 'stock', dish: id, ...patch }, done, r => { toast(r.error); stockUI(); });

/* ================= cart ================= */
const cartCount = () => S.cart.reduce((a, l) => a + l.qty, 0);
const cartTotal = () => S.cart.reduce((a, l) => a + l.qty * l.price, 0);
/* lines are the same only when dish, size, choice and note all match */
function rekey() {
  const seen = new Map();
  S.cart.forEach(l => { l.note = (l.note || '').trim(); l.key = [l.id, l.variant, l.choice, l.note].join('|'); const e = seen.get(l.key); if (e) e.qty = Math.min(20, e.qty + l.qty); else seen.set(l.key, l); });
  S.cart = [...seen.values()];
}
function addToCart(item, variant = '', choice = '', qty = 1, note = '', from) {
  /* the owner may have changed the dish while its sheet was open */
  const cur = BY_ID[item.id]; if (!cur) { toast(item.name + ' is no longer on the menu'); return false; } item = cur;
  if (variant && item.variants && !item.variants.some(v => v.label === variant)) { toast('The sizes of ' + item.name + ' have changed. Please choose again.'); return false; }
  rekey(); if (!S.cart.length || !S.cid) S.cid = uid('c');
  const sk = stockOf(item.id);
  if (sk.lv === 'out') { toast(item.name + ' is out of stock'); return false; }
  let all = true;
  if (sk.qty != null) { const have = S.cart.filter(l => l.id === item.id).reduce((a, l) => a + l.qty, 0); if (have + qty > sk.qty) { toast('Only ' + sk.qty + ' ' + item.name + ' left'); all = false; qty = sk.qty - have; if (qty <= 0) return false; } }
  const vr = item.variants && (item.variants.find(v => v.label === variant) || item.variants[0]);
  variant = vr ? vr.label : '';
  const price = vr ? vr.price : item.price;
  const key = [item.id, variant, choice, note].join('|');
  const ex = S.cart.find(l => l.key === key);
  if (ex && ex.qty + qty > 20) { all = false; toast('20 of one dish is the most per order. Ask the staff for more.'); }
  if (ex) ex.qty = Math.min(20, ex.qty + qty); else S.cart.push({ key, id: item.id, name: item.name, variant, choice, note, price, qty });
  saveGuest(); renderCartbar(); updateRow(item.id);
  if (from) { flyFrom(from); ripple(from); }
  try { navigator.vibrate && navigator.vibrate(8); } catch {}
  addedLabel(item.name);
  const c = $('#cbCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  return all;
}
function changeLine(key, d) {
  const l = S.cart.find(x => x.key === key); if (!l) return;
  if (d > 0) { const sk = stockOf(l.id), have = S.cart.filter(x => x.id === l.id).reduce((a, x) => a + x.qty, 0); if (sk.lv === 'out' || (sk.qty != null && have + d > sk.qty)) { toast(sk.lv === 'out' ? l.name + ' is out of stock' : 'Only ' + sk.qty + ' ' + l.name + ' left'); return; } }
  if (d > 0 && l.qty >= 20) { toast('20 of one dish is the most per order. Ask the staff for more.'); return; }
  l.qty += d;
  if (l.qty <= 0) {
    /* taking the last one out is easy to do by mistake on a phone, so offer Undo for a few seconds */
    const at = S.cart.indexOf(l); S.cart = S.cart.filter(x => x !== l);
    toast(l.name + ' removed', () => { if (S.cart.some(x => x.key === l.key)) return; l.qty = 1; S.cart.splice(Math.min(at, S.cart.length), 0, l); saveGuest(); renderCartbar(); updateRow(l.id); if (sheetOpen() && $('#place')) drawCart(); if (document.activeElement?.closest?.('#toast')) ($$('[data-l]').find(b => b.dataset.l === l.key && b.dataset.d === '1') || $(`.row[data-id="${l.id}"] [data-inc]`))?.focus({ preventScroll: true }); });
  }
  saveGuest(); renderCartbar(); updateRow(l.id);
}
function renderCartbar() {
  const bar = $('#cartbar'), n = cartCount();
  bar.hidden = !(n > 0 && view === 'menu');
  $('#cbCount').textContent = n;
  $('#cbTotal').textContent = money(cartTotal());
  $('#cbItems').textContent = n + (n === 1 ? ' item' : ' items') + (S.table ? ' · Table ' + S.table.slice(1) : '');
}
let alT;
function addedLabel(name) {
  const el = $('#cbItems'); if (!el) return;
  el.classList.add('flash'); el.textContent = name + ' added';
  clearTimeout(alT); alT = setTimeout(() => { el.classList.remove('flash'); renderCartbar(); }, 1400);
}
function ripple(ev) {
  if (reduced) return;
  /* the row was just redrawn, so find the new one */
  const old = ev.target?.closest?.('.row'), row = old && $(`.row[data-id="${old.dataset.id}"]`); if (!row) return;
  const r = row.getBoundingClientRect(), d = document.createElement('i');
  d.className = 'rip'; d.style.left = (ev.clientX - r.left) + 'px'; d.style.top = (ev.clientY - r.top) + 'px';
  row.append(d); setTimeout(() => d.remove(), 700);
}
function confetti() {
  if (reduced) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: 26 }, (_, i) => `<i style="left:${Math.random() * 100}%;--x:${(Math.random() * 2 - 1) * 120}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * .4}s;color:${['#4f6d4d', '#9db09a', '#d9692f', '#f2c46b', '#2c5a3b'][i % 5]}">${ICON.leaf}</i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 3200);
}
function flyFrom(ev) {
  if (reduced) return;
  const tgt = $('#cbCount').getBoundingClientRect();
  const x0 = ev.clientX || innerWidth / 2, y0 = ev.clientY || innerHeight / 2;
  const x1 = tgt.left + tgt.width / 2 - 8, y1 = (tgt.top > 0 && tgt.top < innerHeight ? tgt.top : innerHeight - 50) + tgt.height / 2 - 8;
  const d = document.createElement('i'); d.className = 'fly'; document.body.append(d);
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 120;
  d.animate([
    { transform: `translate(${x0 - 8}px,${y0 - 8}px) scale(.6)`, opacity: 0 },
    { transform: `translate(${mx}px,${my}px) scale(1.2)`, opacity: 1, offset: .45 },
    { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: .6 },
  ], { duration: 700, easing: 'cubic-bezier(.5,0,.5,1)' }).onfinish = () => d.remove();
}

/* ================= staff login (demo) ================= */
const ACCOUNTS = {
  'owner@mitahara.demo': ['owner123', 'OWNER', 'Owner'],
  'kitchen@mitahara.demo': ['kitchen123', 'KITCHEN', 'Kitchen'],
  'counter@mitahara.demo': ['counter123', 'COUNTER', 'Counter'],
};
const ALLOW = { kitchen: ['OWNER', 'KITCHEN'], counter: ['OWNER', 'COUNTER'], stock: ['OWNER', 'KITCHEN', 'COUNTER'], owner: ['OWNER'] };
const SCREEN = { kitchen: 'Kitchen', counter: 'Counter', stock: 'Stock', owner: 'Owner panel' };
let staffUser = null;
try { staffUser = JSON.parse(sessionStorage.getItem('ck-staff')); } catch {}
if (API ? !(staffUser && staffUser.token) : staffUser && staffUser.token) staffUser = null;
const canSee = v => !ALLOW[v] || (staffUser && ALLOW[v].includes(staffUser.role));
function vLogin(v) {
  const wrong = staffUser && !ALLOW[v].includes(staffUser.role);
  return `<section class="login wrap"><div class="lcard">
    <div class="ltop">${PALM}<span class="lock">${ICON.lock}</span><h1>${SCREEN[v]}</h1><p>Staff only. Please log in to continue.</p></div>
    ${wrong ? `<div class="lbody"><p class="lerr">You're logged in as ${esc(staffUser.label)}, which can't open the ${SCREEN[v].toLowerCase()}.</p><button class="btn" type="button" data-logout>Log out and switch account</button><p style="margin-top:14px"><a href="#menu">Back to the guest menu</a></p></div>` : `
    <form class="lbody" id="loginForm" novalidate>
      <div class="field"><label for="lEmail">Email</label><input id="lEmail" type="email" autocomplete="username" required placeholder="you@mitahara.demo"></div>
      <div class="field"><label for="lPass">Password</label><input id="lPass" type="password" autocomplete="current-password" required></div>
      <p class="lerr" id="lErr" role="alert"></p>
      <button class="btn" type="submit" style="width:100%">Log in</button>
      ${API ? '<p class="lnote2">Ask the owner if you don\'t have a login.</p>' : `<div class="demoacc"><b>Demo logins for this preview</b>${Object.entries(ACCOUNTS).filter(([, a]) => ALLOW[v].includes(a[1])).map(([e, a]) => `<button type="button" data-fill="${e}">${a[2]}: ${e} · ${a[0]}</button>`).join('')}
      <small>Owner opens every staff screen. On the live site, logins are checked on the server, like Sip and Smile.</small></div>`}
    </form>`}
  </div></section>`;
}
function renderStaffNav() {
  const nav = $('#staffnav'), isStaff = !!ALLOW[view];
  nav.hidden = !(isStaff && staffUser);
  if (nav.hidden) { nav.innerHTML = ''; return; }
  nav.innerHTML = Object.keys(ALLOW).filter(v => ALLOW[v].includes(staffUser.role)).map(v => `<a href="#${v}" class="${v === view ? 'on' : ''}" ${v === view ? 'aria-current="page"' : ''}>${v[0].toUpperCase() + v.slice(1)}</a>`).join('') + `<button type="button" class="logout" data-logout aria-label="Log out">${ICON.out}<span>Log out</span></button><span class="views-pill" aria-hidden="true"></span>`;
  requestAnimationFrame(movePill);
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'loginForm') return;
  e.preventDefault();
  const em = $('#lEmail').value.trim().toLowerCase(), pw = $('#lPass').value, acc = ACCOUNTS[em];
  if (API) return void serverLogin(em, pw);
  if (!acc || acc[0] !== pw) return loginNo('That email and password don\'t match a staff account.');
  if (!ALLOW[view].includes(acc[1])) { $('#lErr').textContent = 'This account can\'t open the ' + SCREEN[view].toLowerCase() + '.'; return; }
  loggedIn({ email: em, role: acc[1], label: acc[2] });
});
function loginNo(t) { if (!$('#lErr')) return; $('#lErr').textContent = t; $('.lcard').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 320 }); }
function loggedIn(u) {
  staffUser = u; try { sessionStorage.setItem('ck-staff', JSON.stringify(u)); } catch {}
  toast('Logged in as ' + u.label); renderStaffNav(); render(() => scrollTo(0, 0)); if (API) poll();
}
async function serverLogin(em, pw) {
  const b = $('#loginForm button[type=submit]'), at = view; if (b.disabled) return; b.disabled = true; b.textContent = 'Checking…'; $('#lErr').textContent = '';
  const slow = setTimeout(() => { if ($('#lErr')) $('#lErr').textContent = 'The server is waking up. This can take a minute.'; }, 5000);
  try {
    const d = await ask('/api/login', { email: em, password: pw }, 100000); clearTimeout(slow);
    if (!ALLOW[at].includes(d.role)) { fetch(API + '/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + d.token } }).catch(() => {}); if ($('#lErr')) $('#lErr').textContent = 'This account can\'t open the ' + SCREEN[at].toLowerCase() + '.'; }
    else return loggedIn({ email: em, role: d.role, label: d.label, token: d.token });
  } catch (e) { clearTimeout(slow); loginNo(e.said || 'No connection to the restaurant. Please try again.'); }
  if (b.isConnected) { b.disabled = false; b.textContent = 'Log in'; }
}
function logOut() {
  if (API && staffUser) { fetch(API + '/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + staffUser.token } }).catch(() => {}); /* other guests' orders must not stay on this screen */ S.orders = S.orders.filter(o => S.mine.includes(o.id)); }
  staffUser = null; try { sessionStorage.removeItem('ck-staff'); } catch {} renderStaffNav(); render(() => scrollTo(0, 0)); if (API) poll();
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fill]');
  if (f) { $('#lEmail').value = f.dataset.fill; $('#lPass').value = ACCOUNTS[f.dataset.fill][0]; $('#lPass').focus(); return; }
  if (e.target.closest('[data-logout]')) { logOut(); toast('Logged out'); }
});

/* ================= router ================= */
let view = 'menu';
const app = $('#app');
let menuY = null;
try { history.scrollRestoration = 'manual'; } catch {}
function route() {
  let h = location.hash.slice(1) || 'menu';
  const t = h.match(/^table-(\d+)$/);
  let force = false;
  if (t && TABLES.some(x => x.n === +t[1])) { S.table = 'T' + t[1]; S.qr = true; menuY = 0; saveGuest(); toast('Welcome to table ' + t[1]); h = 'menu'; force = true;
    /* the table is saved now; without this, Back would run the scan again and jump to the top */
    history.replaceState(history.state, '', '#menu'); }
  if (!['menu', 'track', 'kitchen', 'counter', 'stock', 'owner'].includes(h)) h = 'menu';
  const changed = force || h !== view || !app.firstChild;
  /* a sheet (cart, dish, sections) left open must not cover the next screen */
  if (h !== view && sheetOpen()) closeSheet();
  const from = view; view = h;
  document.body.classList.toggle("staff", !!ALLOW[h]); renderStaffNav();
  /* coming back to the menu lands where you left it, not at the top photo */
  if (changed) render(() => { const nav = $('#menunav'); scrollTo({ top: h !== 'menu' ? 0 : menuY ?? (from === 'track' && nav ? nav.offsetTop - 50 : 0), behavior: 'instant' }); });
  renderCartbar(); netBar();
}
/* logged in, but the orders are not here yet */
const vWait = () => `<section class="staff wrap waitbox"><div class="ticket"><div class="ticket-top"><h1>${SCREEN[view]}</h1><p>Getting the latest orders…</p>${HILLS(true)}</div></div></section>`;
function movePill() {
  const on = $('.views a.on'), p = $('.views-pill'); if (!on) return;
  p.style.width = on.offsetWidth + 'px'; p.style.transform = `translateX(${on.offsetLeft - 4}px)`;
}
addEventListener('hashchange', route);
addEventListener('resize', () => { navCut(); movePill(); moveInd(); });

function render(then, now) {
  const go = () => {
    if (!canSee(view)) { app.innerHTML = '<div class="view">' + vLogin(view) + '</div>'; setTimeout(() => $('#lEmail')?.focus({ preventScroll: true }), 80); then && then(); keepAwake(); return; }
    if (ALLOW[view] && !hasOrders()) { app.innerHTML = '<div class="view">' + vWait() + '</div>'; then && then(); return; }
    app.innerHTML = '<div class="view">' + ({ menu: vMenu, track: vTrack, kitchen: vKitchen, counter: vCounter, stock: vStock, owner: vOwner }[view])() + '</div>';
    after[view] && after[view]();
    then && then(); keepAwake();
  };
  if (!document.startViewTransition || reduced || now) return go();
  const vt = document.startViewTransition(go);
  /* a quick second change skips the first animation; that is fine, not an error */
  vt.ready.catch(() => {}); vt.finished.catch(() => {});
}
function refresh() {
  if (view === 'menu') { $$('.row').forEach(r => updateRow(r.dataset.id)); tableUI(); livePill(); return; }
  if (!canSee(view) || (ALLOW[view] && !hasOrders())) return;
  /* the stock list is updated in place, so a count being typed is never lost */
  if (view === 'stock' && stockUI()) return;
  const y = scrollY;
  /* keep what someone is typing, the cursor and inner scroll when live orders redraw the screen */
  const sel = keyOf;
  const typed = $$('input, select', app).filter(e => e.type !== 'checkbox' && (e.id || e === document.activeElement) && sel(e)).map(e => [sel(e), e.value]);
  const act = app.contains(document.activeElement) ? document.activeElement : null, focus = act && sel(act);
  let caret = null; try { caret = act && act.selectionStart; } catch {}
  /* a button waiting for its second tap keeps waiting, unless what it would do has changed */
  const arms = $$('[data-armed]', app).map(e => [sel(e), e.dataset.armed, e.until]).filter(a => a[0] && a[2] > Date.now());
  const inner = ['.olist', '.avail', '.pills', '.stockbar', '.hours'].map(q => { const e = $(q, app); return e && [q, e.scrollTop, e.scrollLeft]; }).filter(Boolean);
  const before = {}; $$('.ocard[data-o]').forEach(c => before[c.dataset.o] = c.getBoundingClientRect());
  const go = () => {
    app.innerHTML = '<div class="view still">' + ({ menu: vMenu, track: vTrack, kitchen: vKitchen, counter: vCounter, stock: vStock, owner: vOwner }[view])() + '</div>';
    after[view] && after[view]();
    typed.forEach(([q, v]) => { const e = $(q, app); if (e && e.value !== v) { e.value = v; if (e.id === 'aq' || e.id === 'ndPrice2') e.dispatchEvent(new Event('input')); } });
    arms.forEach(([q, t, until]) => { const e = $(q, app); if (e && e.textContent === t) armed(e, until); });
    /* the chosen category may just have been deleted */
    $$('select', app).forEach(e => { if (e.selectedIndex < 0) e.selectedIndex = 0; });
    inner.forEach(([q, t, l]) => { const e = $(q, app); if (e) { e.scrollTop = t; e.scrollLeft = l; } });
    if (focus) { const e = $(focus, app); if (e) { e.focus({ preventScroll: true }); try { if (caret != null) e.setSelectionRange(caret, caret); } catch {} } }
    scrollTo(0, y);
    if (reduced) return;
    $$('.ocard[data-o]').forEach(c => {
      const b = before[c.dataset.o]; c.style.animation = 'none';
      if (!b) { c.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' }); return; }
      const a = c.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
      if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  };
  go();
}
const after = {};

/* ================= guest: menu ================= */
function rowHTML(it) {
  const inCart = S.cart.filter(l => l.id === it.id).reduce((a, l) => a + l.qty, 0);
  const simple = !it.variants && !it.choices;
  const stk = stockOf(it.id), out = stk.lv === 'out';
  const price = it.variants ? it.variants.map(v => money(v.price)).join(' / ') : money(it.price);
  const sub = [it.variants && it.variants.map(v => v.label).join(' / '), it.choices && it.choices.join(' · ')].filter(Boolean).join(', ');
  const low = stk.lv === 'low' ? `<span class="tag low">${stk.qty != null ? 'Only ' + stk.qty + ' left' : 'Running low'}</span>` : '';
  const tag = low + (it.tag === 'loved' ? '<span class="tag loved">Guest favourite</span>' : it.tag ? `<span class="tag">${esc(it.tag[0].toUpperCase() + it.tag.slice(1))}</span>` : '');
  let act;
  if (out) act = '<button class="add" type="button" disabled>Sold out</button>';
  else if (simple && inCart) act = `<span class="step"><button type="button" data-dec aria-label="One less ${esc(it.name)}">−</button><b>${inCart}</b><button type="button" data-inc aria-label="One more ${esc(it.name)}">+</button></span>`;
  else act = `<button class="add" type="button" data-add aria-label="Add ${esc(it.name)}">${inCart ? inCart + ' added' : 'ADD'}${simple ? '' : '<small>choose</small>'}</button>`;
  return `<div class="row${out ? ' out' : ''}" data-id="${it.id}" data-n="${esc(it.name.toLowerCase())}">
    <span class="vm" title="Vegetarian"></span>
    <span class="nm">${esc(it.name)}${it.note || sub ? `<small>${esc(it.note || sub)}</small>` : ''}</span>
    <span class="pr">${price}${tag}</span>
    <span class="act">${act}</span></div>`;
}
function updateRow(id) {
  const r = $(`.row[data-id="${id}"]`); if (!r) return;
  if (!BY_ID[id]) { r.remove(); return; }
  const t = document.createElement('div'); t.innerHTML = rowHTML(BY_ID[id]);
  const n = t.firstElementChild; n.style.cssText = r.style.cssText;
  const f = r.contains(document.activeElement) ? document.activeElement : null, dec = f && f.hasAttribute('data-dec');
  r.replaceWith(n);
  if (f) ((dec && $('[data-dec]', n)) || $('[data-inc]', n) || $('[data-add]', n))?.focus({ preventScroll: true });
  if (FQ || FP !== 'all') { n.hidden = !matchRow(id); markName(n); }
}
/* the table is fixed after scanning its QR, or while an order from this phone is still open */
const isLocked = () => !!S.qr || S.orders.some(o => S.mine.includes(o.id) && (ACTIVE.includes(o.status) || dueOf(o) > 0));
const curTable = () => S.table ? TABLES.find(t => t.id === S.table) : null;
function ctaHTML() {
  const tb = curTable();
  return `<a class="btn sun" href="#m-${slug(GROUPS[0])}">See the menu <svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
        ${isLocked() && tb ? `<span class="chip lockchip">${ICON.lock} Table ${tb.n}</span>` : `<button class="btn ghost" type="button" data-table>${tb ? 'Table ' + tb.n + ' · change' : 'Choose your table'}</button>`}`;
}
function tablebarHTML() {
  const tb = curTable(), lk = isLocked();
  return `<div><b>${tb ? 'Table ' + tb.n + ' · ' + esc(tb.area) : 'Which table are you at?'}</b><small>${tb ? (S.qr ? 'Orders from this phone go to this table' : lk ? 'You can change it once your open order is served and paid' : 'You can change it until you place an order') : 'Scan the QR on your table, or pick it here'}</small></div>
      <span class="toolbar" style="position:relative;z-index:1">${S.last && S.orders.some(o => o.id === S.last) ? '<a class="btn sun" href="#track">Track order</a>' : ''}${lk && tb ? `<span class="chip lockchip light">${ICON.lock} Locked</span>` : `<button class="btn light" type="button" data-table>${tb ? 'Change' : 'Pick table'}</button>`}</span>`;
}
function tableUI() { const x = $('.table-cta'), y = $('.tablebar'); if (x) x.innerHTML = ctaHTML(); if (y) y.innerHTML = tablebarHTML(); }
function vMenu() {
  const lights = Array.from({ length: 34 }, (_, i) => { const x = i / 33; const y = 14 + Math.sin(x * Math.PI * 3) * 6 + (x * 18); return `<i style="left:${x * 100}%;top:${y}px;animation-delay:${(i % 7) * .35}s"></i>`; }).join('');
  return `
  <section class="hero" id="top">
    <div class="hero-img"></div>
    <div class="lights" aria-hidden="true">${lights}</div>
    <div class="palm l">${PALM}</div><div class="palm r">${PALM}</div>
    <div class="sun-disc" aria-hidden="true"></div>
    <div class="fall" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + i * 11}%;animation-delay:${i * 1.7}s;animation-duration:${11 + (i % 4) * 3}s">${ICON.leaf}</i>`).join('')}</div>
    <svg class="birds" viewBox="0 0 90 30" aria-hidden="true"><path d="M2 14q6-6 12 0q6-6 12 0M34 8q5-5 10 0q5-5 10 0M60 18q5-5 10 0q5-5 10 0"/></svg>
    <div class="wrap">
      <span class="eyebrow rise1">${ICON.pin.replace('<svg', '<svg width="16" height="16" fill="currentColor"')} Takshshila Park &amp; Resorts · NH 30, Jagdalpur</span>
      <h1 class="rise"><em style="--d:0">Mitahara</em><span style="--d:1">The Courtyard Kitchen</span></h1>
      <p class="lede rise1" style="--d:2">Pure-veg North Indian, Chinese and tandoor, served under the trees. Order from your table and we bring it to you.</p>
      <div class="facts rise1" style="--d:3">
        <span class="chip">${ICON.star} 4.2 on Google · 287 reviews</span>
        <span class="chip">${ICON.clock} Opens 11:30 AM</span>
        <span class="chip veg">Pure veg</span>
      </div>
      <div class="table-cta rise1" style="--d:4">
        ${ctaHTML()}
      </div>
    </div>
    ${HILLS()}
  </section>

  <section class="court wrap">
    <div class="court-head reveal"><div><h2>Under the courtyard trees</h2><p>White arches, warm lights and a garden lawn. Pick a seat inside the arch hall or out in the huts.</p></div></div>
    <div class="arches">
      ${[['img/exterior.jpg', 'The arches at night', 'Garden path to the arch hall'], ['img/interior.jpg', 'Arch hall', 'Brick, wood and sage green'], ['img/courtyard-night.jpg', 'Courtyard huts', 'Fairy lights after sunset'], ['img/paneer-tikka.jpg', 'Paneer tikka', 'Straight from the tandoor']]
      .map(([s, a, b], i) => `<figure class="arch reveal" style="transition-delay:${i * 90}ms"><div class="ph"><img src="${s}" alt="${esc(a)}" loading="lazy" decoding="async"></div><figcaption>${a}<small>${b}</small></figcaption></figure>`).join('')}
    </div>
    <p class="credit">Photos from the restaurant's Google Maps listing, used for this demo only.</p>
    <div class="tablebar reveal">
      ${tablebarHTML()}
    </div>
  </section>

  <div class="menunav" id="menunav">
    <div class="wrap">
      <div class="searchrow"><label class="search">${ICON.search}<span class="sr">Search the menu</span><input id="q" type="search" placeholder="Search ${ITEMS.length} dishes, like paneer or mojito" autocomplete="off"></label></div>
      <div class="pills" role="group" aria-label="Quick filters">${PILLS.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${FP === k}">${l}</button>`).join('')}</div>
      <div class="catrow"><button type="button" class="allsec" data-allsec aria-label="All sections"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button><div class="cats" id="cats">${GROUPS.map(g => `<button type="button" data-g="m-${slug(g)}">${gIcon(g)}${esc(g)}</button>`).join('')}<span class="ind" aria-hidden="true"></span></div></div>
    </div>
  </div>

  <section class="menu wrap" id="dishes">
    ${GROUPS.map(g => `<div class="grp ${g === 'Mitahara specials' ? 'special' : ''}" id="m-${slug(g)}">
      <h2 class="reveal">${gIcon(g)}${esc(g)}</h2>
      <div class="grid">${MENU.filter(c => c.group === g).map(c => `<div class="cat reveal" data-cat="${c.id}"><h3>${esc(c.name)}<small>${dishes(c.items.length)}</small></h3>${c.items.map((it, i) => rowHTML(it).replace('<div class="row', `<div style="--i:${Math.min(i, 14)}" class="row`)).join('')}</div>`).join('')}</div>
    </div>`).join('')}
    <div class="empty" id="noHits" hidden role="status">
      <svg class="emleaf" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 50C14 26 30 12 54 10c-2 24-16 40-40 40z" fill="var(--sage)" opacity=".55"/><path d="M14 50 40 24" stroke="var(--moss)" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>
      <p class="emt" id="noHitsT">Nothing on the menu matches that.</p>
      <p class="ems">Try one of these instead</p>
      <div class="emc">${['Paneer', 'Biryani', 'Noodles', 'Naan', 'Mojito', 'Thali'].map(w => `<button type="button" data-try="${w}">${w}</button>`).join('')}</div>
      <button type="button" class="emclr" data-try="">Clear search and filters</button>
    </div>
  </section>

  <footer class="foot">
    <div class="wrap">
      <div><h3>Mitahara : The Courtyard Kitchen</h3><p>Takshshila Park &amp; Resorts, Madhin Chowk, NH 30, Jagdalpur, Chhattisgarh 494001</p></div>
      <div><h3>Hours</h3><p>Opens 11:30 AM every day. Thali is parcel only.</p></div>
      <div><h3>How ordering works</h3><p>Order from your table, it goes straight to the kitchen, and you pay after eating: ask for the bill, then pay cash or scan the waiter's QR.</p></div>
      <p class="small"><b>Demo only, made by Ayush.</b> Courtyard Kitchen is a sample QR table-ordering system made to show Mitahara. It is not the restaurant's official website, and it takes no real orders or payments. Prices are from the restaurant's menu photos, Sep 2024.</p>
    </div>
  </footer>`;
}
after.menu = () => {
  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => io.observe(el));
  new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('away', !e.isIntersecting))).observe($('.hero'));
  // scroll spy
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !jumping) setCat(e.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('.grp').forEach(g => spy.observe(g));
  navCut(); curCat = ''; setCat('m-' + slug(GROUPS[0]));
  // search and quick filters
  $('#q').addEventListener('input', e => { FQ = e.target.value.trim().toLowerCase(); applyFilter(); });
  $$('[data-f]').forEach(b => b.addEventListener('click', () => { FP = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); applyFilter(); }));
  if (FQ || FP !== 'all') { $('#q').value = FQ; applyFilter(); }
  $$('[data-try]').forEach(b => b.addEventListener('click', () => {
    const w = b.dataset.try;
    FQ = w.toLowerCase(); $('#q').value = w;
    if (!w) { FP = 'all'; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'all')); }
    else { FP = 'all'; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'all')); }
    applyFilter();
    const first = $('.row:not([hidden])'); if (first) jumpTo(first.closest('.cat'), first.closest('.grp')?.id); else scrollTo(0, 0);
  }));
};
let FQ = '', FP = 'all';
const PILLS = [['all', 'All'], ['special', 'Mitahara specials'], ['loved', 'Guest favourites'], ['u150', 'Under ₹150'], ['sweet', 'Sweet']];
/* loose spelling: ee=i, oo=u, aa=a, w=v, ph=f, drop h and doubled letters, so panir finds Paneer */
const NQ = new Map();
function norm(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/ph/g, 'f').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/w/g, 'v').replace(/y/g, 'i').replace(/h/g, '').replace(/(.)\1+/g, '$1'); }
const words = s => s.split(/[^a-zA-Z0-9]+/).map(norm).filter(Boolean);
function loose(id) { const it = BY_ID[id]; let v = NQ.get(id); if (!v || v.k !== it.name + it.cat) { v = { k: it.name + it.cat, w: words(it.name + ' ' + it.cat) }; NQ.set(id, v); } return v.w; }
function near(a, b) { /* at most one letter different, added or missing */
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return d + (a.length - i) + (b.length - j) <= 1;
}
const wordHit = (q, w) => w === q || (q.length >= 5 && (w.startsWith(q) || near(q, w)));
let LOOSE = false, QW = [], BYGROUP = false;
function matchRow(id) {
  const it = BY_ID[id];
  const okQ = !FQ || it.name.toLowerCase().includes(FQ) || it.cat.toLowerCase().includes(FQ) || (BYGROUP && it.group.toLowerCase().includes(FQ)) || (LOOSE && QW.length > 0 && QW.every(q => loose(id).some(w => wordHit(q, w))));
  const okP = FP === 'all' || (FP === 'special' && it.group === 'Mitahara specials') || (FP === 'loved' && it.tag === 'loved') || (FP === 'u150' && it.price < 150) || (FP === 'sweet' && (it.tag === 'sweet' || it.catId === 'dessert'));
  return okQ && okP;
}
function markName(r) {
  const nm = r.querySelector('.nm'), name = BY_ID[r.dataset.id].name, first = nm.firstChild;
  const k = FQ ? name.toLowerCase().indexOf(FQ) : -1, span = document.createElement('span');
  span.innerHTML = k >= 0 ? esc(name.slice(0, k)) + '<mark>' + esc(name.slice(k, k + FQ.length)) + '</mark>' + esc(name.slice(k + FQ.length)) : esc(name);
  if (first && (first.nodeType === 3 || first.tagName === 'SPAN')) first.replaceWith(span);
}
function applyFilter() {
  let hits = 0;
  /* also match other spellings by whole word (panir, biriyani, chilli or chilly) */
  QW = words(FQ); LOOSE = FQ.length >= 3;
  /* a section's own name (drinks, main course) counts only when no dish or category has it, so rice does not list every bread */
  BYGROUP = LOOSE && !ITEMS.some(i => i.name.toLowerCase().includes(FQ) || i.cat.toLowerCase().includes(FQ));
  $$('.row').forEach(r => { const ok = matchRow(r.dataset.id); r.hidden = !ok; hits += ok; markName(r); });
  $$('.cat').forEach(c => c.hidden = !$$('.row', c).some(r => !r.hidden));
  $$('.grp').forEach(g => g.hidden = !$$('.cat', g).some(c => !c.hidden));
  $('#noHits').hidden = hits > 0;
  const nt = $('#noHitsT');
  if (nt && !hits) nt.textContent = FQ ? `No dish called “${FQ}”${FP !== 'all' ? ' with this filter' : ''}.` : 'No dish fits this filter.';
  $$('.reveal').forEach(el => el.classList.add('in'));
}
/* own page scroll, so no other smooth scroll can cancel it (a Chrome issue with two smooth scrolls at once) */
let jumping = false, jumpRAF = 0;
function jumpTo(el, catId) {
  if (!el) return;
  if (el.closest('.grp')?.hidden || el.hidden) { FQ = ''; FP = 'all'; const q = $('#q'); if (q) q.value = ''; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'all')); applyFilter(); }
  if (catId) setCat(catId);
  const nav = $('#menunav');
  const offset = () => (nav ? parseFloat(getComputedStyle(nav).top) + nav.offsetHeight : 60) + 6;
  const target = () => Math.max(0, el.getBoundingClientRect().top + scrollY - offset());
  cancelAnimationFrame(jumpRAF);
  const y0 = scrollY, y1 = target(), dist = y1 - y0;
  if (reduced || Math.abs(dist) < 4) { scrollTo(0, y1); return; }
  jumping = true;
  const dur = Math.min(900, 320 + Math.abs(dist) * .12), t0 = performance.now();
  const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  const stop = () => { jumping = false; cancelAnimationFrame(jumpRAF); removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
  addEventListener('wheel', stop, { passive: true, once: true }); addEventListener('touchstart', stop, { passive: true, once: true });
  const step = t => {
    const k = Math.min(1, (t - t0) / dur);
    scrollTo(0, y0 + (target() - y0) * ease(k));
    if (k < 1 && jumping) jumpRAF = requestAnimationFrame(step); else { if (jumping) scrollTo(0, target()); stop(); }
  };
  jumpRAF = requestAnimationFrame(step);
}
let curCat = '';
function setCat(id) {
  if (id === curCat) return; curCat = id;
  $$('#cats button').forEach(b => { const on = b.dataset.g === id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  moveInd();
}
/* on a low screen only the section strip stays pinned; this is how much of the bar above it slides away */
function navCut() { const n = $('#menunav'), c = $('.catrow'); if (n && c) n.style.setProperty('--cut', Math.max(0, c.offsetTop - 10) + 'px'); }
function moveInd() {
  const on = $('#cats button.on'), ind = $('#cats .ind'); if (!on || !ind) return;
  ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
  const c = $('#cats'); c.scrollLeft = on.offsetLeft - c.clientWidth / 2 + on.offsetWidth / 2;
}

/* parallax + topbar */
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (view === 'menu' && $('#menunav')) menuY = scrollY;
    $('#topbar').classList.toggle('scrolled', scrollY > 8);
    const h = $('.hero-img'); if (h && !reduced && scrollY < 900) h.style.setProperty('--py', scrollY * .35 + 'px');
  });
}, { passive: true });

/* ================= guest: choose table, customize, cart, checkout ================= */
function tableSheet(then) {
  openSheet(`<h2 id="sheetTitle">Where are you sitting?</h2><p class="sub">Each table has its own QR code. In this demo, tap your table.</p>
    <div class="tables">${TABLES.map(t => `<button type="button" data-t="${t.id}" aria-pressed="${S.table === t.id}" class="${S.table === t.id ? 'on' : ''}"><b>Table ${t.n}</b><small>${esc(t.area)}</small></button>`).join('')}</div>`,
  b => b.addEventListener('click', e => {
    const x = e.target.closest('[data-t]'); if (!x) return;
    S.table = x.dataset.t; saveGuest(); sheetDone = () => { tableUI(); renderCartbar(); toast('Table ' + S.table.slice(1) + ' selected'); then && then(); };
    closeSheet();
  }));
}
function customize(it, ev) {
  const hasV = !!it.variants;
  let qty = 1;
  openSheet(`<h2 id="sheetTitle">${esc(it.name)}</h2><p class="sub">${esc(it.cat)}${it.note ? ' · ' + esc(it.note) : ''}</p>
    ${hasV ? `<div class="opts" role="radiogroup" aria-label="Size">${it.variants.map((v, i) => `<label class="opt"><span style="display:flex;gap:12px;align-items:center"><input type="radio" name="v" value="${esc(v.label)}" ${i === 0 ? 'checked' : ''}><span class="dot"></span>${esc(v.label)}</span><span>${money(v.price)}</span></label>`).join('')}</div>` : ''}
    ${it.choices ? `<div class="opts" role="radiogroup" aria-label="Choice">${it.choices.map((c, i) => `<label class="opt"><span style="display:flex;gap:12px;align-items:center"><input type="radio" name="c" value="${esc(c)}" ${i === 0 ? 'checked' : ''}><span class="dot"></span>${esc(c)}</span></label>`).join('')}</div>` : ''}
    <div class="field"><label for="cNote">Anything for the kitchen?</label><input id="cNote" maxlength="80" placeholder="Less spicy, no onion…"></div>
    <div class="sheet-foot"><span class="qty"><button type="button" data-q="-1" aria-label="One less">−</button><b id="cq">1</b><button type="button" data-q="1" aria-label="One more">+</button></span>
    <button class="btn" type="button" id="cAdd">Add · <span id="cp"></span></button></div>`,
  b => {
    const price = () => (hasV ? it.variants.find(v => v.label === $('input[name=v]:checked', b).value).price : it.price) * qty;
    const up = () => { $('#cq', b).textContent = qty; $('#cp', b).textContent = money(price()); };
    up();
    b.addEventListener('change', up);
    b.addEventListener('click', e => {
      const q = e.target.closest('[data-q]'); if (q) { qty = Math.max(1, Math.min(20, qty + +q.dataset.q)); up(); }
      if (e.target.closest('#cAdd')) {
        const v = hasV ? $('input[name=v]:checked', b).value : '', c = it.choices ? $('input[name=c]:checked', b).value : '';
        const note = $('#cNote', b).value.trim();
        const unit = price() / qty;
        sheetDone = () => { if (!addToCart(it, v, c, qty, note, ev)) return; const n = BY_ID[it.id], u = hasV ? n.variants.find(x => x.label === v).price : n.price; toast(n.name + ' added' + (u !== unit ? '. The price is now ' + money(u) + '.' : '')); };
        closeSheet();
      }
    });
  });
}
let noteKey = null;
const lineHTML = l => `<div class="line"><span class="nm">${esc(l.name)}<small>${esc([l.variant, l.choice, l.note].filter(Boolean).join(' · ') || money(l.price) + ' each')}</small></span>${noteKey === l.key
    ? `<span class="lnote"><input data-ln="${esc(l.key)}" maxlength="80" placeholder="Less spicy, no onion…" aria-label="Note for ${esc(l.name)}" value="${esc(l.note)}"><button type="button" class="mini" data-lnok>Done</button></span>`
    : `<button type="button" class="notebtn" data-lnopen="${esc(l.key)}" aria-label="${l.note ? 'Change' : 'Add'} note for ${esc(l.name)}">${l.note ? 'Change note' : '+ Add note'}</button>`}<span class="lp">${money(l.price * l.qty)}</span>
      <span class="qty"><button type="button" data-l="${esc(l.key)}" data-d="-1" aria-label="One less ${esc(l.name)}">−</button><b>${l.qty}</b><button type="button" data-l="${esc(l.key)}" data-d="1" aria-label="One more ${esc(l.name)}">+</button></span></div>`;
const placeLabel = () => S.table ? 'Place order · ' + money(cartTotal()) : 'Choose table and place order';
/* after a quantity change only the lines and totals are redrawn; name, note and payment stay as they are */
function drawCart() {
  const box = $('#sheetBody .lines'), f = document.activeElement?.dataset?.l, d = document.activeElement?.dataset?.d, ln = document.activeElement?.dataset?.ln, at = ln != null ? document.activeElement.selectionStart : 0;
  box.classList.add('still'); box.innerHTML = S.cart.map(lineHTML).join('');
  $('#sumN').textContent = 'Items (' + cartCount() + ')'; $('#sumA').textContent = $('#sumT').textContent = money(cartTotal());
  $('#place').textContent = placeLabel(); $('#stockErr').textContent = '';
  if (ln != null) { const n = $('[data-ln]', box); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(at, at); } }
  if (f) $$('[data-l]', box).find(b => b.dataset.l === f && b.dataset.d === d)?.focus({ preventScroll: true });
}
function cartSheet() {
  if (!S.cart.length) { closeSheet(); return; }
  noteKey = null; rekey(); saveGuest();
  const tb = curTable();
  const html = `<h2 id="sheetTitle">Your order</h2><p class="sub">${tb ? 'Table ' + tb.n + ' · ' + esc(tb.area) : 'No table chosen yet'}</p>
    <div class="lines">${S.cart.map(lineHTML).join('')}</div>
    <div class="guest2"><div class="field"><label for="gName">Your name</label><input id="gName" aria-describedby="eName" autocomplete="name" maxlength="40" required placeholder="Name for the order" value="${esc(S.guest?.name || '')}"><span class="err" id="eName"></span></div>
    <div class="field"><label for="gPhone">Mobile number</label><input id="gPhone" aria-describedby="ePhone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="18" required placeholder="10-digit mobile" value="${esc(S.guest?.phone || '')}"><span class="err" id="ePhone"></span></div></div>
    <div class="field"><label for="oNote">Note for the whole order</label><textarea id="oNote" rows="2" maxlength="160" placeholder="Serve the starters first…">${esc(S.cartNote || '')}</textarea></div>
    <p class="paynote">${ICON.bill}<span>Pay after you eat: cash at the counter, or scan the QR the waiter brings.</span></p>
    <p class="err" id="stockErr" role="alert"></p>
    <div class="sum"><div><span id="sumN">Items (${cartCount()})</span><span id="sumA">${money(cartTotal())}</span></div><div class="tot"><span>To pay after eating</span><span id="sumT">${money(cartTotal())}</span></div></div>
    <div class="sheet-foot"><button class="btn sun" type="button" id="place">${placeLabel()}</button></div>`;
  const PH = /^[6-9]\d{9}$/;
  openSheet(html, b => {
    b.addEventListener('input', e => {
      if (e.target.id === 'gName' || e.target.id === 'gPhone') { S.guest = { name: $('#gName').value, phone: $('#gPhone').value }; e.target.removeAttribute('aria-invalid'); $(e.target.id === 'gName' ? '#eName' : '#ePhone').textContent = ''; }
      if (e.target.id === 'oNote') S.cartNote = e.target.value;
      if (e.target.dataset.ln) { const l = S.cart.find(x => x.key === e.target.dataset.ln); if (l) l.note = e.target.value; }
      saveGuest();
    });
    const noteDone = () => { noteKey = null; rekey(); saveGuest(); drawCart(); };
    b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.ln) { e.preventDefault(); noteDone(); } });
    b.addEventListener('click', e => {
      if (!sheetOpen() || $('#place')?.disabled) return; /* a second tap while the sheet slides away must not order twice */
      const nb = e.target.closest('[data-lnopen]');
      if (nb) { noteKey = nb.dataset.lnopen; rekey(); drawCart(); $('.lnote input', b)?.focus(); return; }
      if (e.target.closest('[data-lnok]')) { noteDone(); return; }
      const d = e.target.closest('[data-d]');
      if (d) { changeLine(d.dataset.l, +d.dataset.d); if (!S.cart.length) return closeSheet(); drawCart(); if (e.detail === 0 && !S.cart.some(l => l.key === d.dataset.l)) $('#toast.act .undo')?.focus(); return; }
      if (!e.target.closest('#place') || !S.cart.length) return;
      if (!S.table) { sheetDone = () => tableSheet(cartSheet); return closeSheet(); }
      pull();
      const badStock = [...new Set(S.cart.filter(l => { const sk = stockOf(l.id); const have = S.cart.filter(x => x.id === l.id).reduce((a, x) => a + x.qty, 0); return !BY_ID[l.id] || sk.lv === 'out' || (sk.qty != null && have > sk.qty); }).map(l => l.name))];
      if (badStock.length) { $('#stockErr').textContent = badStock.join(', ') + (badStock.length > 1 ? ' are' : ' is') + ' no longer available in that amount. Please change your order.'; $('#stockErr').scrollIntoView({ block: 'nearest' }); return; }
      const nm = $('#gName').value.trim(), ph = $('#gPhone').value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      $('#eName').textContent = nm.length < 2 ? 'Please add your name' : '';
      $('#ePhone').textContent = PH.test(ph) ? '' : 'Please add a 10-digit mobile number';
      [['#gName', nm.length < 2], ['#gPhone', !PH.test(ph)]].forEach(([q, no]) => no ? $(q).setAttribute('aria-invalid', 'true') : $(q).removeAttribute('aria-invalid'));
      const bad = $('#sheetBody [aria-invalid]'); if (bad) { bad.focus(); bad.closest('.field').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
      S.guest = { name: nm, phone: ph.slice(0, 5) + ' ' + ph.slice(5) };
      rekey();
      placeOrder($('#oNote').value.trim());
    });
  });
}
function placeOrder(note) {
  const sent = S.cart.map(l => ({ id: l.id, name: l.name, qty: l.qty, variant: l.variant, choice: l.choice, price: l.price, note: l.note })), keys = S.cart.map(l => l.key), btn = $('#place');
  if (API) { btn.disabled = true; btn.textContent = 'Sending your order…'; }
  const slow = API && setTimeout(() => { if (btn.isConnected) { $('#stockErr').textContent = 'Still connecting to the restaurant. This can take a minute. Please keep this page open.'; $('#stockErr').scrollIntoView({ block: 'nearest' }); } }, 5000);
  act({ t: 'place', table: S.table, name: S.guest.name, phone: S.guest.phone, note, cid: S.cid, items: sent }, ({ id }) => {
    clearTimeout(slow); const go = () => { location.hash = 'track'; toast('Order ' + id + ' placed'); setTimeout(confetti, 250); };
    /* the cart may already be sliding away, because it is empty now */
    if (!sheet.hidden) { sheetDone = go; closeSheet(); } else go();
  }, r => {
    clearTimeout(slow); if (!btn.isConnected || !sheetOpen()) return toast(r.error);
    btn.disabled = false; drawCart(); $('#stockErr').textContent = r.error; $('#stockErr').scrollIntoView({ block: 'nearest' });
  }, ({ id }) => {
    /* only what was sent leaves the cart */
    keys.forEach((k, i) => { const l = S.cart.find(x => x.key === k); if (l) l.qty -= sent[i].qty; }); S.cart = S.cart.filter(l => l.qty > 0);
    S.cid = undefined; if (!S.mine.includes(id)) S.mine.push(id); S.last = id; S.cartNote = ''; saveGuest();
  });
}

/* the logo goes to the very top of the menu */
document.addEventListener('click', e => { if (!e.target.closest('.brand')) return; menuY = 0; if (view === 'menu') { e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' }); } });
/* clicks on the menu */
app.addEventListener('click', e => {
  if (e.target.closest('[data-table]')) return tableSheet();
  const g = e.target.closest('[data-g]');
  if (g) { jumpTo(document.getElementById(g.dataset.g), g.dataset.g); return; }
  const row = e.target.closest('.row'); if (!row) return;
  const it = BY_ID[row.dataset.id]; if (!it || isOut(it.id)) return;
  if (e.target.closest('[data-dec]')) { const l = S.cart.find(x => x.id === it.id); l && changeLine(l.key, -1); return; }
  if (e.target.closest('[data-inc]')) { addToCart(it, '', '', 1, '', e); return; }
  const go = () => (it.variants || it.choices) ? customize(it, e) : addToCart(it, '', '', 1, '', e);
  if (!S.table) return tableSheet(go);
  go();
});
$('#cartbtn').addEventListener('click', cartSheet);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#m-"]'); if (!a) return;
  e.preventDefault(); const id = a.getAttribute('href').slice(1); jumpTo(document.getElementById(id), id);
});

/* ================= guest: track ================= */
const FLOW = [
  ['APPROVED', 'Order received', 'The kitchen has your order'],
  ['PREPARING', 'Being cooked', 'Fresh from the tandoor and the wok'],
  ['READY', 'Ready to serve', 'On its way to your table'],
  ['SERVED', 'Served', 'Enjoy your meal'],
];
const rank = s => FLOW.findIndex(f => f[0] === s);
const lastRank = {};
function vTrack() {
  const o = S.orders.find(x => x.id === S.last) || S.orders.filter(x => S.mine.includes(x.id)).pop();
  if (!o) return `<section class="track wrap"><div class="ticket"><div class="ticket-top"><h1>No order yet</h1><p>Add dishes from the menu and place an order.</p>${HILLS(true)}</div><div class="ticket-body"><a class="btn" href="#menu">Back to the menu</a></div></div></section>`;
  const r = rank(o.status), rej = o.status === 'REJECTED' || o.status === 'CANCELLED', canc = o.status === 'CANCELLED';
  const mineList = S.orders.filter(x => S.mine.includes(x.id));
  const switcher = mineList.length > 1 ? `<div class="pills mineSw" role="group" aria-label="Your orders">${mineList.slice().reverse().map(x => `<button type="button" data-mine="${x.id}" aria-pressed="${x.id === o.id}">${x.id} · ${esc((FLOW.find(f => f[0] === x.status) || [0, x.status === 'CANCELLED' ? 'Cancelled' : 'Not accepted'])[1])}</button>`).join('')}</div>` : '';
  setTimeout(() => { lastRank[o.id] = r; }, 0);
  const tot = o.items.reduce((a, l) => a + l.qty * l.price, 0);
  return `<section class="track wrap">${switcher}<div class="ticket" data-order="${o.id}">
    <div class="ticket-top"><i class="tprog" style="--p:${rej ? 0 : Math.max(.08, r / (FLOW.length - 1))}"></i><h1>${canc ? 'Order cancelled' : rej ? 'Order not accepted' : o.status === 'SERVED' ? 'Enjoy your meal' : 'Order ' + o.id}</h1><p>${o.name ? esc(o.name) + ' · ' : ''}Table ${o.table.slice(1)} · ${esc(o.area)} · placed ${timeOf(o.created)}</p>${HILLS(true)}</div>
    <div class="ticket-body">${etaHTML(o)}${billHTML(o)}${rateHTML(o)}
      <ol class="steps">${FLOW.map((f, i) => `<li class="${rej ? (i === 0 ? 'no' : '') : i < r || (i === r && o.status === 'SERVED') ? 'done' : i === r ? 'now' : ''}${lastRank[o.id] !== undefined && lastRank[o.id] !== r && (i === r || i === r - 1) ? ' just' : ''}"><span class="bub">${ICON.check}</span><span><b>${f[1]}</b><small>${rej && i === 0 ? (canc ? (o.cancelReq?.status === 'approved' ? 'The restaurant accepted your request and cancelled this order.' : o.cancelledBy === 'guest' ? 'You cancelled this order.' : 'The restaurant cancelled this order. Please ask the staff.') : 'The restaurant could not take this order. ' + (o.reason ? 'Reason: ' + esc(o.reason) : 'Please ask the staff.')) : f[2]}</small></span></li>`).join('')}</ol>
      ${o.cancelReq && ['open', 'declined'].includes(o.cancelReq.status) && ACTIVE.includes(o.status) ? `<div class="creq" role="status">${o.cancelReq.status === 'open' ? 'You asked to cancel. The restaurant will reply here.' : o.cancelReq.status === 'declined' ? 'The restaurant could not cancel this order because your food is already being made.' : ''}</div>` : ''}
      <div class="receipt">${o.items.map(l => `<div class="r"><span>${l.qty} × ${esc(l.name)}${l.variant || l.choice || l.note ? ` <small style="color:var(--ink2)">(${esc([l.variant, l.choice, l.note].filter(Boolean).join(', '))})</small>` : ''}</span><span>${money(l.qty * l.price)}</span></div>`).join('')}
        ${o.note ? `<div class="r rnote"><span>Note: ${esc(o.note)}</span></div>` : ''}<div class="r tot"><span>Total</span><span>${money(tot)}</span></div>
        <div class="r"><span>Payment</span><span class="badge ${o.refunded ? 'ref' : o.paid && !rej && !dueOf(o) ? 'paid' : 'due'}">${o.refunded ? 'Refunded' : o.paid && rej ? 'Refund at the counter' : o.paid && dueOf(o) ? money(dueOf(o)) + ' more to pay' : o.paid ? paidHow(o) : rej ? 'Nothing to pay' : o.status === 'SERVED' ? 'To pay' : 'Pay after eating'}</span></div></div>${rej ? '' : splitHTML(o.status === 'SERVED' && dueOf(o) ? dueHere(o) : tot)}
      <div class="toolbar" style="margin-top:16px"><a class="btn" href="#menu">Order more</a><button class="btn ghost" type="button" id="again">Add the same again</button>${['APPROVED'].includes(o.status) ? `<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel order</button>` : ['PREPARING', 'READY'].includes(o.status) && !(o.cancelReq && ['open', 'declined'].includes(o.cancelReq.status)) ? `<button class="btn ghost" type="button" data-act="askcancel:${o.id}">Ask to cancel</button>` : ''}${!API && !rej && o.status !== 'SERVED' ? '<button class="btn ghost" type="button" id="autoplay">Play (demo)</button>' : ''}</div>
      <div class="asks">${ASKS.map(([w, l, i]) => { const on = (S.asks || []).some(a => a.table === askTable(o) && a.what === w); return `<button type="button" class="ask${on ? ' sent' : ''}" data-ask="${w}">${ICON[on ? 'check' : i]}<span>${l}${on ? '<small>Asked</small>' : ''}</span></button>`; }).join('')}</div>
      <p class="demo-hint">This updates live as the kitchen moves your order along.${API ? '' : ' In this demo, press Play to see it run.'}</p>
    </div></div></section>`;
}
let auto = null, SPLIT = 1;
/* a guide for the guest while the food is on its way; needs a few served orders to mean anything */
function etaHTML(o) {
  if (!['APPROVED', 'PREPARING'].includes(o.status)) return '';
  const t = S.times || serveTimes(S.orders.filter(isToday)); if (t.length < 3) return '';
  return `<p class="eta">${ICON.clock}<span>Orders today have taken about <b>${Math.max(1, Math.round(mean(t)))} min</b> to reach the table</span></p>`;
}
function splitHTML(tot) {
  return `<div class="splitb"><span><b>Split the bill</b><small aria-live="polite">${SPLIT > 1 ? money(Math.ceil(tot / SPLIT)) + ' each for ' + SPLIT + ' people' + (tot % SPLIT ? ', rounded up' : '') : 'Choose how many people are paying'}</small></span>
    <span class="qty"><button type="button" id="spM" data-sp="-1" aria-label="One person less" ${SPLIT < 2 ? 'disabled' : ''}>−</button><b>${SPLIT}</b><button type="button" id="spP" data-sp="1" aria-label="One person more" ${SPLIT > 19 ? 'disabled' : ''}>+</button></span></div>`;
}
const ASKS = [['Call staff to the table', 'Call waiter', 'bell'], ['Bring a water bottle', 'Water bottle', 'drop'], ['Clean the table', 'Clean table', 'table'], ['Bring plates and spoons', 'Plates, spoons', 'spoon'], ['Bring tissues', 'Tissues', 'tissue'], ['Pack the leftovers', 'Pack leftovers', 'pack']];
/* once the food is served the guest can ask for the bill; the counter gets the message and takes the money */
const dueHere = o => S.orders.filter(x => S.mine.includes(x.id) && x.table === o.table).reduce((a, x) => a + dueOf(x), 0);
/* requests go to the table of an open order; after that, to the table the guest scanned last */
const askTable = o => o && (ACTIVE.includes(o.status) || dueOf(o) > 0) ? o.table : S.table || (o && o.table);
function billHTML(o) {
  if (o.status !== 'SERVED' || !dueOf(o)) return '';
  const due = dueHere(o);
  return wantsBill(o.table) ? `<div class="billcard sent" role="status"><div class="bt"><span>Your bill is on its way</span><b>${money(due)}</b></div><p>Pay cash at the counter, or scan the QR the waiter brings to your table.</p><button class="btn ghost" type="button" data-unask>Not yet, still eating</button></div>`
    : `<div class="billcard"><div class="bt"><span>Finished eating?</span><b>${money(due)}</b></div><button class="btn sun" type="button" data-ask="${BILL}">Ask for the bill</button><p>We tell the counter. Then pay cash there, or scan the QR the waiter brings.</p></div>`;
}
function rateHTML(o) {
  if (o.status !== 'SERVED') return '';
  return `<div class="rate"><b>${o.rating ? 'Thank you for telling us' : 'How was your meal?'}</b>
    <div class="stars" role="group" aria-label="Rate your meal">${[1, 2, 3, 4, 5].map(n => `<button type="button" id="star${n}" data-rate="${n}" class="${n <= (o.rating || 0) ? 'on' : ''}" aria-pressed="${n === o.rating}" aria-label="${n} ${n === 1 ? 'star' : 'stars'}">${ICON.star}</button>`).join('')}</div>
    ${!o.rating ? '' : o.said ? `<p class="said">“${esc(o.said)}”</p>` : '<form id="sayForm" class="say"><input id="sayIn" maxlength="140" placeholder="Anything to add?" aria-label="Tell the owner more"><button class="btn" type="submit">Send</button></form>'}</div>`;
}
app.addEventListener('click', e => {
  const s = e.target.closest('[data-sp]'); if (s) { SPLIT = Math.max(1, Math.min(20, SPLIT + +s.dataset.sp)); refresh(); return; }
  const r = e.target.closest('[data-rate]'); if (r) { const o = S.orders.find(x => x.id === r.closest('[data-order]').dataset.order); if (o) act({ t: 'rate', id: o.id, rating: +r.dataset.rate }); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'sayForm') return; e.preventDefault();
  const said = $('#sayIn').value.trim(); if (!said) { $('#sayIn').focus(); return; }
  act({ t: 'say', id: e.target.closest('[data-order]').dataset.order, said }, () => toast('Sent to the owner'));
});
app.addEventListener('click', e => { const m = e.target.closest('[data-mine]'); if (!m) return; S.last = m.dataset.mine; saveGuest(); render(); livePill(); });
after.track = () => {
  $('#again')?.addEventListener('click', e => {
    const o = S.orders.find(x => x.id === S.last); if (!o) return;
    let n = 0; const resized = [];
    const had = cartCount(), want = o.items.reduce((a, l) => a + l.qty, 0);
    o.items.forEach(l => { const it = BY_ID[l.id]; if (!it || isOut(it.id)) return; let v = l.variant;
      /* the owner renamed a size: the one with the same price is the same size */
      if (v && it.variants && !it.variants.some(x => x.label === v)) { const m = it.variants.filter(x => x.price === l.price); if (m.length !== 1) { resized.push(it.name); return; } v = m[0].label; }
      addToCart(it, v, l.choice, l.qty, l.note); });
    n = cartCount() - had;
    const sz = resized.length ? 'The sizes of ' + [...new Set(resized)].join(', ') + ' have changed. Please choose from the menu.' : '';
    toast(sz ? (n ? n + (n === 1 ? ' item' : ' items') + ' added. ' : '') + sz : n ? n + (n === 1 ? ' item' : ' items') + ' added to your cart' + (n < want ? '. The rest is sold out or at its limit.' : '') : 'Those dishes are sold out right now');
    if (n) e.currentTarget.disabled = true; /* a second tap would add everything twice */
    if (n) setTimeout(() => { location.hash = 'menu'; setTimeout(cartSheet, 500); }, 400);
  });
  $('#autoplay')?.addEventListener('click', () => {
    clearInterval(auto); const id = S.last;
    toast('Playing the kitchen side');
    auto = setInterval(() => {
      const o = S.orders.find(x => x.id === id); if (!o) return clearInterval(auto);
      const r = rank(o.status); if (r < 0 || r >= FLOW.length - 1) return clearInterval(auto);
      act({ t: 'play', id }, ({ to }) => { if (to === 'SERVED') { clearInterval(auto); setTimeout(confetti, 300); } });
    }, 2200);
  });
};

/* ================= staff: shared bits ================= */
function ocard(o, acts, cls = '') {
  return `<article class="ocard ${cls}" data-o="${o.id}"><div class="oh"><b>Table ${o.table.slice(1)}</b><small class="${['APPROVED', 'PREPARING'].includes(o.status) && now() - o.created > 15 * 60000 ? 'late' : ''}">${o.id} · ${ago(o.created)}</small></div>
    ${view === 'kitchen' && ['APPROVED', 'PREPARING'].includes(o.status) ? (() => { const m = (now() - o.created) / 60000; return `<div class="age ${m > 20 ? 'late' : m > 10 ? 'mid' : ''}" title="${Math.round(m)} minutes since ordered"><i style="--w:${Math.min(100, Math.round(m / 25 * 100))}%"></i></div>`; })() : ''}
    ${o.name ? `<div class="who">${esc(o.name)}${view === 'counter' || view === 'owner' ? ' · ' + esc(o.phone || '') : ''}</div>` : ''}
    <ul>${o.items.map((l, ix) => `<li class="${l.done ? 'done' : ''}" ${view === 'kitchen' && o.status === 'PREPARING' ? `data-tick="${o.id}:${ix}" role="button" tabindex="0" aria-pressed="${!!l.done}"` : ''}><i>${l.qty}×</i><span>${esc(l.name)}${l.variant || l.choice || l.note ? ` <small>${esc([l.variant, l.choice, l.note].filter(Boolean).join(' · '))}</small>` : ''}</span></li>`).join('')}</ul>
    ${o.note ? `<div class="note">${esc(o.note)}</div>` : ''}
    ${view === 'kitchen' && o.edited && ['APPROVED', 'PREPARING'].includes(o.status) ? `<div class="note">Changed by the counter ${ago(o.edited)}</div>` : ''}
    ${o.cancelReq && o.cancelReq.status === 'open' && ALLOW[view] ? `<div class="creq">Guest asked to cancel ${ago(o.cancelReq.at)}<span class="toolbar"><button class="btn sun" type="button" data-act="okcancel:${o.id}">Approve cancel</button><button class="btn ghost" type="button" data-act="nocancel:${o.id}">Decline</button></span></div>` : ''}
    <div class="acts">${acts}</div></article>`;
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [what, id] = b.dataset.act.split(':');
  if (['cancel', 'refund', 'okcancel'].includes(what) && !armed(b)) return;
  const o = S.orders.find(x => x.id === id), refundNote = r => r.paid ? (view === 'track' ? '. The counter will refund your payment.' : '. It was paid, so the counter has to refund it.') : '';
  /* one step forward, with Undo for a wrong tap */
  const step = (to, msg, then) => act({ t: 'step', id, to }, () => { then && then(); toast(id + msg, () => act({ t: 'back', id, from: to }, () => toast(id + ' is back where it was'))); });
  const map = {
    reject: () => rejectSheet(id),
    cancel: () => act({ t: 'cancel', id, view, guest: view === 'track' }, r => toast(id + ' cancelled' + refundNote(r))),
    refund: () => o && act({ t: 'refund', id, shown: tookOf(o) }, r => toast(money(r.got) + ' refund recorded for ' + id)),
    edit: () => editOrder(id),
    bill: () => billSheet(id),
    askcancel: () => act({ t: 'askcancel', id }, r => toast(r.cancelled ? 'Order cancelled' : 'Cancel request sent to the restaurant')),
    okcancel: () => act({ t: 'okcancel', id, view }, r => toast(id + ' cancelled' + refundNote(r))),
    nocancel: () => act({ t: 'nocancel', id }, () => toast('Cancel request declined for ' + id)),
    cook: () => step('PREPARING', ' is cooking'),
    ready: () => step('READY', ' is ready', chime),
    served: () => step('SERVED', ' served'),
    paid: () => o && takePay(id, 'cash', dueOf(o)),
    paidqr: () => o && takePay(id, 'qr', dueOf(o)),
    giveback: () => o && act({ t: 'giveback', id, shown: backOf(o) }, () => toast('Difference given back for ' + id)),
  };
  map[what] && map[what]();
});
/* the guest sees the reason on the tracking page */
const REASONS = ['A dish has just run out', 'The kitchen is full right now', 'We are closing soon'];
function rejectSheet(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  openSheet(`<h2 id="sheetTitle">Reject ${o.id}?</h2><p class="sub">Table ${o.table.slice(1)} · ${esc(o.name || '')} · ${money(orderTotal(o))}. The guest sees the reason you pick.</p>
    <div class="opts" role="radiogroup" aria-label="Reason">${[...REASONS, ''].map((r, i) => `<label class="opt"><span style="display:flex;gap:12px;align-items:center"><input type="radio" name="rr" value="${esc(r)}" ${i === REASONS.length ? 'checked' : ''}><span class="dot"></span>${r || 'No reason'}</span></label>`).join('')}</div>
    <div class="field"><label for="rrOwn">Or write your own</label><input id="rrOwn" maxlength="80" placeholder="Like: the tandoor is off today"></div>
    <div class="sheet-foot"><button class="btn sun" type="button" id="rrGo">Reject order</button></div>`,
  b => b.addEventListener('click', e => {
    if (!e.target.closest('#rrGo') || !sheetOpen()) return;
    const reason = $('#rrOwn').value.trim() || $('input[name=rr]:checked', b).value;
    sheetDone = () => act({ t: 'reject', id, reason }, r => toast(id + ' rejected' + (r.paid ? '. It was paid, so the counter has to refund it.' : '')));
    closeSheet();
  }));
}
/* until: a redrawn button keeps its first deadline, so it can never stay armed */
function armed(b, until = Date.now() + 3500) {
  if (b.dataset.armed) { b.disarm(); return true; }
  const t = b.textContent, al = b.getAttribute('aria-label'); b.removeAttribute('aria-label'); b.dataset.armed = t; b.until = until; b.textContent = 'Tap again to confirm'; b.classList.add('arm');
  b.disarm = () => { if (!b.dataset.armed) return; delete b.dataset.armed; b.textContent = t; if (al) b.setAttribute('aria-label', al); b.classList.remove('arm'); };
  setTimeout(b.disarm, until - Date.now());
  return false;
}
/* shown: the amount on the screen; if the bill changed meanwhile, show the new one first */
function takePay(id, how, shown, sheetToo) {
  act({ t: 'pay', id, how, shown }, () => toast((how === 'cash' ? 'Cash' : 'QR payment') + ' received for ' + id), r => { if (r.code === 'changed' && sheetToo) billSheet(id); toast(r.error); });
}
const tableOrders = t => L.tableOrders(S, t);
function tableState(t) {
  const l = tableOrders(t); if (!l.length) return ['free', 'Free'];
  const has = s => l.some(o => o.status === s);
  if (wantsBill(t)) return ['wants', 'Wants the bill'];
  return has('READY') ? ['ready', 'Food ready'] : has('APPROVED') ? ['wait', 'New order'] : has('PREPARING') ? ['cook', 'Cooking'] : ['pay', 'To pay'];
}
function tableBill(t) {
  const l = tableOrders(t), n = t.slice(1);
  if (!l.length) return toast('Table ' + n + ' is free');
  const take = l.filter(o => dueOf(o) > 0), due = take.reduce((a, o) => a + dueOf(o), 0);
  const total = l.reduce((a, o) => a + orderTotal(o), 0), left = l.reduce((a, o) => a + dueOf(o), 0);
  openSheet(`<div class="bill"><h2 id="sheetTitle">Table ${n} · Bill</h2><p class="sub">Mitahara · ${esc(TABLES.find(x => x.id === t).area)} · ${l.length} ${l.length === 1 ? 'order' : 'orders'} · ${timeOf(Date.now())}</p>
    ${l.map(o => `<div class="receipt"><div class="r rh"><b>${o.id} · ${esc(o.name || '')}</b><span class="badge ${dueOf(o) ? 'due' : 'paid'}">${dueOf(o) ? money(dueOf(o)) + ' due' : 'Paid'}</span></div>${o.items.map(i => `<div class="r"><span>${i.qty} × ${esc(i.name)}${i.variant ? ' (' + esc(i.variant) + ')' : ''}</span><span>${money(i.qty * i.price)}</span></div>`).join('')}</div>`).join('')}
    <div class="sum"><div><span>All orders</span><span>${money(total)}</span></div><div><span>Already paid</span><span>${money(total - left)}</span></div><div class="tot"><span>To pay</span><span>${money(left)}</span></div></div>
    <p class="credit">A demo bill, not a tax invoice.</p></div>
    <div class="sheet-foot"><button class="btn ghost" type="button" data-print>Print</button>${due ? `<button class="btn ghost" type="button" id="tbQr">QR · ${money(due)}</button><button class="btn" type="button" id="tbPaid">Cash · ${money(due)}</button>` : ''}</div>`,
  b => b.addEventListener('click', e => {
    if (!e.target.closest('#tbPaid, #tbQr') || !sheetOpen()) return;
    const how = e.target.closest('#tbQr') ? 'qr' : 'cash';
    sheetDone = () => act({ t: 'payTable', table: t, ids: take.map(o => o.id), how, shown: due }, r => toast(money(r.got) + (how === 'cash' ? ' cash' : ' by QR') + ' received for table ' + n), r => { if (r.code === 'changed') tableBill(t); toast(r.error); });
    closeSheet();
  }));
}
app.addEventListener('click', e => { const t = e.target.closest('[data-tb]'); if (t) tableBill(t.dataset.tb); });
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) print(); });
function billSheet(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const tot = o.items.reduce((a, l) => a + l.qty * l.price, 0), shown = dueOf(o);
  openSheet(`<div class="bill"><h2 id="sheetTitle">Mitahara · Bill</h2><p class="sub">${o.id} · Table ${o.table.slice(1)} · ${esc(o.name || '')} · ${timeOf(o.created)}</p>
    <div class="receipt">${o.items.map(l => `<div class="r"><span>${l.qty} × ${esc(l.name)}${l.variant ? ' (' + esc(l.variant) + ')' : ''}</span><span>${money(l.qty * l.price)}</span></div>`).join('')}
    <div class="r tot"><span>Total</span><span>${money(tot)}</span></div>
    <div class="r"><span>Payment</span><span class="badge ${o.paid && !dueOf(o) ? 'paid' : 'due'}">${o.paid && dueOf(o) ? money(dueOf(o)) + ' still due' : o.paid ? paidHow(o) : 'Not paid yet'}</span></div></div>
    <p class="credit">Prices as on the restaurant's menu. A demo bill, not a tax invoice.</p></div>
    <div class="sheet-foot"><button class="btn ghost" type="button" data-print>Print</button>${dueOf(o) ? `<button class="btn ghost" type="button" id="billQr">QR · ${money(dueOf(o))}</button><button class="btn" type="button" id="billPaid">Cash · ${money(dueOf(o))}</button>` : ''}</div>`,
  b => b.addEventListener('click', e => { if (e.target.closest('#billPaid, #billQr') && sheetOpen()) { const how = e.target.closest('#billQr') ? 'qr' : 'cash'; sheetDone = () => takePay(id, how, shown, true); closeSheet(); } }));
}
function editOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o || o.status !== 'APPROVED') return toast('The kitchen has already started on ' + id);
  const lines = o.items.map((l, ix) => ({ ...l, ix }));
  const draw = () => `<h2 id="sheetTitle">Edit ${o.id} · Table ${o.table.slice(1)}</h2><p class="sub">${esc(o.name || '')} · change quantities or remove dishes until the kitchen starts cooking</p>
    <div class="lines">${lines.map((l, i) => `<div class="line"><span class="nm">${esc(l.name)}<small>${esc([l.variant, l.choice].filter(Boolean).join(' · ') || money(l.price) + ' each')}</small></span><span class="lp">${money(l.qty * l.price)}</span>
      <span class="qty"><button type="button" data-el="${i}" data-d="-1" aria-label="One less ${esc(l.name)}">−</button><b>${l.qty}</b><button type="button" data-el="${i}" data-d="1" aria-label="One more ${esc(l.name)}">+</button></span></div>`).join('') || '<p class="muted">No dishes left. Saving will cancel this order.</p>'}</div>
    <div class="sum"><div class="tot"><span>New total</span><span>${money(lines.reduce((a, l) => a + l.qty * l.price, 0))}</span></div></div>
    <div class="sheet-foot"><button class="btn" type="button" id="eoSave">Save changes</button></div>`;
  openSheet(draw(), b => b.addEventListener('click', e => {
    const d = e.target.closest('[data-el]');
    if (d) { const l = lines[+d.dataset.el];
      if (+d.dataset.d > 0) { const sk = stockOf(l.id), was = o.items.filter(x => x.id === l.id).reduce((n, x) => n + x.qty, 0), now = lines.filter(x => x.id === l.id).reduce((n, x) => n + x.qty, 0); if (sk.qty != null && now + 1 > sk.qty + was) { toast('No more ' + l.name + ' in stock'); return; } }
      l.qty = Math.min(20, l.qty + +d.dataset.d); if (l.qty <= 0) lines.splice(+d.dataset.el, 1); const { el, d: dir } = d.dataset; b.innerHTML = draw(); ($(`[data-el="${el}"][data-d="${dir}"]`, b) || $('#eoSave')).focus({ preventScroll: true }); return; }
    if (e.target.closest('#eoSave')) {
      sheetDone = () => act({ t: 'edit', id, was: o.edited || 0, lines: lines.map(l => [l.ix, l.qty]) }, r => toast(id + (r.cancelled ? ' cancelled' : ' updated')));
      closeSheet();
    }
  }));
}
let actx, sound = false;
/* browsers keep a page silent until someone touches it, so after a reload staff are asked for one tap */
const soundBtn = () => sound ? '' : `<button class="btn sun sndbtn" type="button">${ICON.bell}Turn on sound</button>`;
function unlock(e) {
  if (sound || !e.isTrusted) return; sound = true;
  try { actx = actx || new AudioContext(); actx.resume(); } catch {}
  if (e.target.closest?.('.sndbtn')) { chime(); toast('Sound is on'); }
  setTimeout(() => $$('.sndbtn').forEach(b => b.remove()), 0);
}
addEventListener('click', unlock, true); addEventListener('keydown', unlock, true);
/* the kitchen and counter tablets should not fall asleep between orders */
let wake = null, wakeBusy = false;
async function keepAwake() {
  if (!navigator.wakeLock || wakeBusy) return;
  const want = () => ['kitchen', 'counter'].includes(view) && canSee(view) && !document.hidden;
  if (!want()) { const w = wake; wake = null; if (w) w.release().catch(() => {}); return; }
  if (wake) return;
  wakeBusy = true;
  try { const w = await navigator.wakeLock.request('screen'); wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); } catch {}
  wakeBusy = false; if (wake && !want()) keepAwake();
}
document.addEventListener('visibilitychange', () => keepAwake());
function chime() {
  try { actx = actx || new AudioContext(); if (actx.state === 'suspended') actx.resume(); const t = actx.currentTime;
    [660, 880].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .14); g.gain.linearRampToValueAtTime(.12, t + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .14 + .5); o.connect(g).connect(actx.destination); o.start(t + i * .14); o.stop(t + i * .14 + .55); });
  } catch {}
}
const sampleNote = () => S.orders.some(o => o.sample) ? '<p class="credit" style="margin-top:10px">Orders MT-101 to MT-106 are sample orders for this demo.</p>' : '';

/* ================= kitchen ================= */
function cookSum() {
  const by = new Map(), open = S.orders.filter(o => ['APPROVED', 'PREPARING'].includes(o.status));
  open.forEach(o => o.items.forEach(l => { if (l.done) return; const n = l.name + ([l.variant, l.choice].filter(Boolean).length ? ' (' + [l.variant, l.choice].filter(Boolean).join(', ') + ')' : ''), e = by.get(n) || { q: 0, t: new Set() }; e.q += l.qty; e.t.add(o.table.slice(1)); by.set(n, e); }));
  if (!by.size) return '';
  return `<div class="cooksum"><h2>To cook now</h2><ul>${[...by].sort((a, b) => b[1].q - a[1].q || a[0].localeCompare(b[0])).map(([n, e]) => `<li><b>${e.q}×</b><span>${esc(n)}<small>${e.t.size === 1 ? 'Table' : 'Tables'} ${[...e.t].sort((a, b) => a - b).join(', ')}</small></span></li>`).join('')}</ul></div>`;
}
function vKitchen() {
  const col = (title, list, acts, cls) => `<div class="col"><h2>${title}<span>${list.length}</span></h2>${list.length ? list.map(o => ocard(o, acts(o), cls)).join('') : '<p class="muted">Nothing here right now</p>'}</div>`;
  const by = s => S.orders.filter(o => o.status === s).sort((a, b) => a.created - b.created);
  return `<section class="staff wrap">
    <div class="staff-head"><div><h1>Kitchen</h1><p>New orders appear here as soon as guests place them. A chime plays when one arrives or changes.</p></div>
      <div class="toolbar">${soundBtn()}<span class="clock" id="kclock">${timeOf(Date.now())}</span><button class="btn ghost" type="button" id="bigText" aria-pressed="${document.body.classList.contains('big')}">Large text</button></div></div>
    ${cookSum()}
    <div class="board">
      ${col('New tickets', by('APPROVED'), o => `<button class="btn sun" type="button" data-act="cook:${o.id}">Start cooking</button><button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`, 'new')}
      ${col('Cooking', by('PREPARING'), o => `<button class="btn" type="button" data-act="ready:${o.id}">Mark ready</button><button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`)}
      ${col('Ready to serve', by('READY'), o => `<button class="btn ghost" type="button" data-act="served:${o.id}">Served</button>`, 'ready')}
    </div>${sampleNote()}</section>`;
}

/* ================= counter ================= */
function vCounter() {
  /* an order is in the first column until the kitchen starts on it, then with the payments, so it never shows twice */
  const isNew = o => o.status === 'APPROVED', pend = S.orders.filter(isNew);
  const stage = { PREPARING: 'cooking', READY: 'food ready', SERVED: 'served' }, turn = o => (o.status === 'SERVED' ? wantsBill(o.table) ? 0 : 1 : o.status === 'READY' ? 2 : 3);
  const due = S.orders.filter(o => !isNew(o) && dueOf(o) > 0).sort((a, b) => turn(a) - turn(b) || a.created - b.created), back = S.orders.filter(o => !isNew(o) && backOf(o) > 0);
  const dueSum = S.orders.reduce((a, o) => a + dueOf(o), 0);
  return `<section class="staff wrap">
    <div class="staff-head"><div><h1>Counter</h1><p>New orders go straight to the kitchen. You can change or reject one until cooking starts. Guests pay after eating: take cash, or bring your QR to the table.</p></div>${soundBtn()}</div>
    <div class="strip"><div><small>New orders</small><b>${pend.length}</b></div><div><small>Still to collect</small><b>${money(dueSum)}</b></div><div><small>Table requests</small><b>${(S.asks || []).length}</b></div><div><small>Cancel requests</small><b>${S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open').length}</b></div></div>
    ${(() => { const rq = S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED'); return rq.length ? `<div class="col" style="margin-bottom:16px"><h2>Cancel requests<span>${rq.length}</span></h2>${rq.map(o => ocard(o, '')).join('')}</div>` : ''; })()}
    ${(() => { const rf = S.orders.filter(owesRefund); return rf.length ? `<div class="col" style="margin-bottom:16px"><h2>Refunds to give<span>${rf.length}</span></h2>${rf.map(o => ocard(o, `<span class="badge due" style="align-self:center">${o.status === 'REJECTED' ? 'Rejected' : 'Cancelled'} after paying</span><button class="btn" type="button" data-act="refund:${o.id}">Refund ${money(tookOf(o))}</button>`)).join('')}</div>` : ''; })()}
    ${(S.asks || []).length ? `<div class="asklist">${S.asks.slice().sort((a, b) => (b.what === BILL) - (a.what === BILL) || a.at - b.at).map(a => { const bill = a.what === BILL, d = bill ? tableOrders(a.table).reduce((n, o) => n + dueOf(o), 0) : 0; return `<div class="askrow${bill ? ' wants' : ''}"><span class="pulse-dot"></span><b>Table ${a.table.slice(1)}</b><span>${bill ? 'Needs the bill' + (d ? ' · ' + money(d) : '') : esc(a.what)} · ${ago(a.at)}</span><span class="toolbar">${d ? `<button class="btn sun" type="button" data-tb="${a.table}">Open bill</button>` : ''}<button class="btn${d ? ' ghost' : ''}" type="button" data-done="${a.id}">Done</button></span></div>`; }).join('')}</div>` : ''}
    <div class="board" style="grid-template-columns:repeat(2,minmax(280px,1fr))">
      <div class="col"><h2>New orders<span>${pend.length}</span></h2>${pend.length ? pend.map(o => ocard(o, `${backOf(o) > 0 ? `<span class="badge due" style="align-self:center">Give back ${money(backOf(o))}</span><button class="btn" type="button" data-act="giveback:${o.id}">Given back</button>` : ''}<button class="btn ghost" type="button" data-act="edit:${o.id}">Edit</button><button class="btn ghost" type="button" data-act="bill:${o.id}">Bill</button><button class="btn ghost" type="button" data-act="reject:${o.id}">Reject</button>`, 'new')).join('') : '<p class="muted">No new orders</p>'}</div>
      <div class="col"><h2>Payments to collect<span>${due.length}</span></h2>${back.map(o => ocard(o, `<span class="badge due" style="align-self:center">Give back ${money(backOf(o))}</span><button class="btn" type="button" data-act="giveback:${o.id}">Given back</button>`)).join('')}${due.length ? due.map(o => ocard(o, `<span class="dueline"><span class="badge due">${money(dueOf(o))} due · ${stage[o.status]}</span></span><button class="btn" type="button" data-act="paid:${o.id}">Paid cash</button><button class="btn" type="button" data-act="paidqr:${o.id}">Paid by QR</button><button class="btn ghost" type="button" data-act="bill:${o.id}">Bill</button>${o.status !== 'SERVED' ? `<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>` : ''}`)).join('') : '<p class="muted">Everyone has paid</p>'}</div>
    </div>
    <h2 class="tbh">Tables</h2><p class="credit">Tap a table to see everything it ordered and take one payment.</p>
    <div class="tbs">${TABLES.map(t => { const [k, l] = tableState(t.id), d = tableOrders(t.id).reduce((a, o) => a + dueOf(o), 0); return `<button type="button" class="tb ${k}" data-tb="${t.id}"><b>${t.n}</b><span>${l}</span><small>${d ? money(d) + ' due' : k === 'free' ? esc(t.area) : 'Paid'}</small></button>`; }).join('')}</div>${sampleNote()}</section>`;
}

/* ================= stock ================= */
let SQ = '', SF = 'all';
function vStock() {
  const lv = { in: 'In stock', low: 'Low', out: 'Out' };
  const list = ALLCATS.flatMap(c => c.items);
  const n = k => list.filter(it => stockOf(it.id).lv === k).length;
  return `<section class="staff wrap">
    <div class="staff-head"><div><h1>Stock</h1><p>Set each dish to in stock, low or out. Add a count if you want it to go down as guests order. Out-of-stock dishes can't be ordered.</p></div></div>
    <div class="strip three"><div><small>In stock</small><b>${n('in')}</b></div><div><small>Low</small><b>${n('low')}</b></div><div><small>Out</small><b>${n('out')}</b></div></div>
    <div class="panel">
      <label class="search" style="margin-bottom:10px">${ICON.search}<span class="sr">Find a dish</span><input id="sq" type="search" placeholder="Find a dish" autocomplete="off" value="${esc(SQ)}"></label>
      <div class="stockbar pills" role="group" aria-label="Show">${[['all', 'All dishes'], ['low', 'Low'], ['out', 'Out']].map(([k, l]) => `<button type="button" data-sf="${k}" aria-pressed="${SF === k}">${l}</button>`).join('')}</div>
      <div id="stockList">${list.map(it => { const sk = stockOf(it.id); return `<div class="stockrow" data-n="${esc(it.name.toLowerCase())}" data-lv="${sk.lv}"><span class="nm">${esc(it.name)}<small>${esc(it.cat)}</small></span><span class="lvl ${sk.lv}">${lv[sk.lv]}${sk.qty != null ? ' · ' + sk.qty : ''}</span>
        <span class="seg" role="group" aria-label="Stock for ${esc(it.name)}">${['in', 'low', 'out'].map(k => `<button type="button" data-st="${it.id}:${k}" data-lv="${k}" class="${sk.lv === k ? 'on' : ''}" aria-pressed="${sk.lv === k}">${lv[k]}</button>`).join('')}</span>
        <label class="cnt">Count<input type="number" inputmode="numeric" min="0" max="999" data-cnt="${it.id}" value="${sk.qty ?? ''}" placeholder="Qty" aria-label="Count for ${esc(it.name)}"></label></div>`; }).join('')}</div>
    </div></section>`;
}
const stockIds = () => ALLCATS.flatMap(c => c.items).map(it => it.id + it.name + it.cat).join('|');
let stockSig = '';
function stockUI() {
  const box = $('#stockList'); if (!box || stockSig !== stockIds()) return false;
  const lv = { in: 'In stock', low: 'Low', out: 'Out' }, n = { in: 0, low: 0, out: 0 };
  $$('.stockrow', box).forEach(r => {
    const inp = $('[data-cnt]', r), sk = stockOf(inp.dataset.cnt), t = $('.lvl', r), v = String(sk.qty ?? ''); n[sk.lv]++;
    r.dataset.lv = sk.lv; t.className = 'lvl ' + sk.lv; t.textContent = lv[sk.lv] + (sk.qty != null ? ' · ' + sk.qty : ''); if (inp.value !== v || inp.validity.badInput) { if (inp !== document.activeElement || inp.dataset.set) inp.value = v; } delete inp.dataset.set;
    $$('[data-st]', r).forEach(b => { const on = b.dataset.lv === sk.lv; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  });
  $$('.strip b').forEach((b, i) => { b.textContent = n[['in', 'low', 'out'][i]]; }); filterStock(); return true;
}
function filterStock() {
  $$('.stockrow').forEach(r => r.hidden = !(r.dataset.n.includes(SQ) && (SF === 'all' || r.dataset.lv === SF)));
}
after.stock = () => {
  stockSig = stockIds();
  filterStock();
  $('#sq').addEventListener('input', e => { SQ = e.target.value.trim().toLowerCase(); filterStock(); });
};
app.addEventListener('click', e => {
  const f = e.target.closest('[data-sf]');
  if (f) { SF = f.dataset.sf; $$('[data-sf]').forEach(x => x.setAttribute('aria-pressed', x === f)); filterStock(); return; }
  const b = e.target.closest('[data-st]'); if (!b) return;
  const [id, k] = b.dataset.st.split(':');
  const patch = { level: k }, had = S.stock?.[id]?.qty; if (k === 'out' && had != null) patch.qty = 0; if (k !== 'out' && had === 0) patch.qty = null;
  setStock(id, patch, () => { const is = stockOf(id); stockUI();
    toast((BY_ID[id]?.name || 'Dish') + ': ' + (k === 'in' && is.lv === 'low' ? 'only ' + is.qty + ' left, so it still shows as low' : { in: 'in stock', low: 'running low', out: 'out of stock' }[k])); });
});
app.addEventListener('change', e => {
  const c = e.target.closest('[data-cnt]'); if (!c) return;
  c.dataset.set = '1';
  if (c.validity.badInput) { stockUI(); toast('Please type the count as a number'); return; }
  const v = c.value === '' ? null : Math.max(0, Math.min(999, Math.round(+c.value)));
  const id = c.dataset.cnt, cur = (S.stock || {})[id] || {}, level = v === 0 ? 'out' : cur.level === 'out' && v > 0 ? 'in' : undefined;
  setStock(id, { qty: v, ...(level ? { level } : {}) }, () => { stockUI(); toast((BY_ID[id]?.name || 'Dish') + (v === null ? ': count removed' : ': ' + v + ' left')); });
});

/* ================= owner ================= */
let otab = 'today', OF = 'all', OQ = '';
function filterOrders() {
  const l = $$('.olist .orow'); l.forEach(r => r.hidden = !r.dataset.n.includes(OQ));
  const none = $('#oNone'); if (none) none.hidden = !l.length || l.some(r => !r.hidden);
}
const OFS = [['all', 'All'], ['active', 'In progress'], ['served', 'Served'], ['closed', 'Cancelled'], ['refund', 'Refunds'], ['req', 'Cancel requests']];
const OFN = {
  all: () => true,
  active: o => ['APPROVED', 'PREPARING', 'READY'].includes(o.status),
  served: o => o.status === 'SERVED',
  closed: o => ['CANCELLED', 'REJECTED'].includes(o.status),
  refund: o => o.refunded || (o.paid && ['CANCELLED', 'REJECTED'].includes(o.status)),
  req: o => o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED',
};
app.addEventListener('click', e => { const f = e.target.closest('[data-of]'); if (!f) return; OF = f.dataset.of; refresh(); });
function vOwner() {
  const tot = orderTotal, day = S.orders.filter(inDay);
  /* refunded orders are not sales */
  const ok = day.filter(o => !CLOSED.includes(o.status) && !o.refunded);
  const refunds = day.filter(o => o.refunded).reduce((a, o) => a + (o.refundAmt ?? tookOf(o)), 0);
  const sales = ok.reduce((a, o) => a + tot(o), 0);
  const paid = ok.reduce((a, o) => a + tot(o) - dueOf(o), 0);
  const live = S.orders.filter(o => ['APPROVED', 'PREPARING', 'READY'].includes(o.status)).length;
  const counts = {}; ok.forEach(o => o.items.forEach(l => counts[l.name] = (counts[l.name] || 0) + l.qty));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top[0]?.[1] || 1;
  const label = { APPROVED: 'Sent to kitchen', PREPARING: 'Cooking', READY: 'Ready', SERVED: 'Served', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
  const tabs = ['today', 'menu', 'tables', 'staff'].map(t => `<button type="button" data-ot="${t}" aria-pressed="${otab === t}" class="${otab === t ? 'on' : ''}">${{ today: 'Today', menu: 'Menu editor', tables: 'Table QR codes', staff: 'Staff' }[t]}</button>`).join('');
  /* kitchen speed: minutes from order placed to served, for orders the demo timed */
  const timed = serveTimes(ok);
  const avgServe = timed.length ? Math.round(mean(timed)) : null;
  const onTime = timed.filter(m => m <= 20).length;
  const speedPanel = `<div class="panel speed"><h2>Kitchen speed</h2>${timed.length
    ? `<div class="spd"><div><small>Average time to serve</small><b>${avgServe} min</b></div><div><small>Served within 20 min</small><b>${onTime} of ${timed.length}</b></div></div><div class="spdbar" role="img" aria-label="${onTime} of ${timed.length} orders served within 20 minutes"><i data-w="${Math.round(onTime / timed.length * 100)}"></i></div>`
    : '<p class="muted">Times show here once an order placed today is marked served.</p>'}</div>`;
  const rated = day.filter(o => o.rating).sort((a, b) => b.created - a.created), avgR = rated.length ? mean(rated.map(o => o.rating)) : 0;
  const ratePanel = `<div class="panel"><h2>What guests said</h2>${rated.length
    ? `<div class="ravg"><b>${avgR.toFixed(1)}</b><span>${ICON.star} from ${rated.length} ${rated.length === 1 ? 'rating' : 'ratings'} today</span></div><div class="rlist">${rated.slice(0, 8).map(o => `<div><b>${o.rating} ${ICON.star}</b><span>${o.said ? esc(o.said) : '<em>No comment</em>'}<small>${o.id} · Table ${o.table.slice(1)} · ${esc(o.name || '')}</small></span></div>`).join('')}</div>`
    : '<p class="muted">Guests can rate their meal once it is served. Ratings show here.</p>'}</div>`;
  let body = '';
  if (otab === 'today') body = `
    <div class="kpis">
      <div class="kpi"><small>Sales today</small><b data-count="${sales}" data-money="1">${money(sales)}</b></div>
      <div class="kpi"><small>Orders</small><b data-count="${ok.length}">${ok.length}</b></div>
      <div class="kpi"><small>Average order</small><b data-count="${Math.round(ok.length ? sales / ok.length : 0)}" data-money="1">${money(ok.length ? sales / ok.length : 0)}</b></div>
      <div class="kpi"><small>Collected so far</small><b data-count="${paid}" data-money="1">${money(paid)}</b></div>
    </div>
    ${(() => { const cash = ok.filter(o => o.paid && o.pay === 'cash').reduce((a, o) => a + tot(o) - dueOf(o), 0), onl = paid - cash, pc = paid ? Math.round(cash / paid * 100) : 0; return `<div class="split panel"><div class="split-top"><span><i class="sw1"></i>Cash ${money(cash)}</span><span><i class="sw2"></i>QR ${money(onl)}</span>${sales > paid ? `<span>Not paid yet ${money(sales - paid)}</span>` : ''}${refunds ? `<span>Refunded ${money(refunds)}</span>` : ''}</div><div class="split-bar"><i style="--w:${pc}%"></i></div></div>`; })()}
    <div class="panels">
      <div class="panel"><h2>Orders by hour</h2>${hourChart(ok, tot)}</div>
      ${speedPanel}
      <div class="panel"><h2>Most ordered today</h2><div class="bars">${top.map(([n, c]) => `<div class="bar"><span>${esc(n)}</span><b>${c}</b><span class="tr"><i data-w="${Math.round(c / max * 100)}"></i></span></div>`).join('') || '<p class="muted">No orders yet</p>'}</div></div>
      ${ratePanel}
      <div class="panel"><h2>All orders · ${live} in progress</h2><div class="pills" role="group" aria-label="Show orders" style="margin:-4px 0 10px">${OFS.map(([k, l]) => `<button type="button" data-of="${k}" aria-pressed="${OF === k}">${l} (${day.filter(OFN[k]).length})</button>`).join('')}</div><label class="search" style="margin-bottom:10px">${ICON.search}<span class="sr">Find an order</span><input id="oq" type="search" placeholder="Order, table, name or phone" autocomplete="off" value="${esc(OQ)}"></label><p class="muted" id="oNone" hidden>No order matches that</p><div class="olist">${day.filter(OFN[OF]).reverse().map(o => `<div class="orow" data-n="${esc([o.id, 'table ' + o.table.slice(1), o.name, o.phone, (o.phone || '').replace(' ', '')].join(' ').toLowerCase())}"><b>${o.id}</b><span>Table ${o.table.slice(1)} · ${esc(o.name || '')} · ${(n => n + (n === 1 ? ' item' : ' items'))(o.items.reduce((a, l) => a + l.qty, 0))}</span><span>${money(tot(o))}</span><span class="s">${timeOf(o.created)} · ${label[o.status]}${o.reason ? ' (' + esc(o.reason) + ')' : ''}${o.phone ? ' · ' + esc(o.phone) : ''}</span><span class="badge ${o.refunded ? 'ref' : owesRefund(o) ? 'due' : o.paid && !dueOf(o) ? 'paid' : CLOSED.includes(o.status) ? '' : 'due'}">${o.refunded ? 'Refunded' : owesRefund(o) ? 'Refund due' : o.paid && !dueOf(o) ? 'Paid' : ['REJECTED', 'CANCELLED'].includes(o.status) ? 'No charge' : 'Due'}</span>${(() => {
      const a = [];
      if (o.status === 'APPROVED') a.push(`<button class="btn ghost" type="button" data-act="reject:${o.id}">Reject</button>`);
      if (o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED') a.push(`<button class="btn sun" type="button" data-act="okcancel:${o.id}">Approve cancel request</button>`, `<button class="btn ghost" type="button" data-act="nocancel:${o.id}">Decline</button>`);
      else if (['APPROVED', 'PREPARING', 'READY'].includes(o.status)) a.push(`<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`);
      if (o.paid && !o.refunded && ['SERVED', 'CANCELLED', 'REJECTED'].includes(o.status)) a.push(`<button class="btn ghost" type="button" data-act="refund:${o.id}">Refund ${money(tookOf(o))}</button>`);
      return a.length ? `<span style="grid-column:1/-1" class="toolbar oacts">${a.join('')}</span>` : '';
    })()}</div>`).join('') || '<p class="muted">No orders here</p>'}</div></div>
    </div>
    <div class="toolbar" style="margin-top:16px"><button class="btn" type="button" id="copySum">Copy today's summary</button><button class="btn ghost" type="button" id="resetDemo">Reset demo data</button></div>${sampleNote()}`;
  if (otab === 'menu') body = `<div class="panels">
    <form class="panel" id="addCat" novalidate><h2>Add a category</h2>
      <div class="field"><label for="ncName">Category name</label><input id="ncName" maxlength="40" placeholder="Like Chaat or Sizzlers" required></div>
      <div class="field"><label for="ncGroup">Menu section</label><select id="ncGroup">${ALLGROUPS.map(g => `<option>${esc(g)}</option>`).join('')}</select></div>
      <p class="err" id="ncErr" role="alert"></p><button class="btn" type="submit">Add category</button></form>
    <form class="panel" id="addDish" novalidate><h2>Add a dish</h2>
      <div class="field"><label for="ndCat">Category</label><select id="ndCat">${ALLCATS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="ndName">Dish name</label><input id="ndName" maxlength="60" required></div>
      <div class="guest2"><div class="field"><label for="ndPrice">Price ₹</label><input id="ndPrice" type="number" inputmode="numeric" min="1" max="99999" required></div>
      <div class="field"><label for="ndPrice2">Second size ₹ (optional)</label><input id="ndPrice2" type="number" inputmode="numeric" min="1" max="99999" placeholder="Like full plate"></div></div>
      <div class="guest2" id="ndSizes" hidden><div class="field"><label for="ndL1">First size name</label><input id="ndL1" maxlength="20" placeholder="Half"></div>
      <div class="field"><label for="ndL2">Second size name</label><input id="ndL2" maxlength="20" placeholder="Full"></div></div>
      <p class="err" id="ndErr" role="alert"></p><button class="btn" type="submit">Add dish</button></form>
  </div>
  <div class="panel" style="margin-top:16px"><div class="ptop"><h2>All dishes</h2>${menuSig !== '{}' ? '<button type="button" class="mini" id="menuBack">Undo all menu changes</button>' : ''}</div><p class="credit" style="margin:-6px 0 10px">Switch a dish off when it runs out, or edit its name and price. Guests see changes straight away.</p>
    <label class="search" style="margin-bottom:10px">${ICON.search}<span class="sr">Find a dish</span><input id="aq" type="search" placeholder="Find a dish" autocomplete="off"></label>
    <div class="avail">${ALLCATS.map(c => `<div class="mcat"><div class="mhead"><b>${esc(c.name)}</b><small>${esc(c.group)} · ${dishes(c.items.length)}</small><button type="button" class="mini" aria-label="Edit category ${esc(c.name)}" data-me="rencat:${c.id}">Edit</button><button type="button" class="mini" aria-label="Delete category ${esc(c.name)}" data-me="delcat:${c.id}">Delete</button></div>
      ${c.items.map(it => `<div class="mrow" data-n="${esc(it.name.toLowerCase())}"><span>${esc(it.name)} <small style="color:var(--ink2)">· ${it.variants ? it.variants.map(v => money(v.price)).join(' / ') : money(it.price)}</small></span><button type="button" class="mini" aria-label="Edit ${esc(it.name)}" data-me="edit:${it.id}">Edit</button><span class="sw"><input type="checkbox" data-av="${it.id}" ${isOut(it.id) ? '' : 'checked'} aria-label="${esc(it.name)} available"><span></span></span></div>`).join('') || '<p class="muted" style="padding:8px">No dishes yet. Add one above.</p>'}</div>`).join('')}</div></div>`;
  if (otab === 'tables') body = `<div class="panel qrpanel"><div class="ptop"><h2>Print one QR code per table</h2><button type="button" class="btn" data-print>Print all</button></div><p class="credit" style="margin:0 0 12px">Each code opens the menu with that table already chosen. On the live site these point to the restaurant's own web address.</p>
    <div class="qrs">${TABLES.map(t => `<div class="qr"><span class="qrt">Mitahara</span><div class="qrc" data-q="${t.n}"></div><b>Table ${t.n}</b><small>${esc(t.area)}</small><span class="qrt">Scan to see the menu and order</span></div>`).join('')}</div></div>`;
  if (otab === 'staff') body = `<div class="panel"><h2>Who can open which screen</h2><p class="credit" style="margin:-6px 0 12px">Each person signs in with their own login. ${API ? 'The server checks every sign-in.' : 'On the live site the server checks every sign-in.'}</p>
    <div class="stafflist">${Object.entries(ACCOUNTS).map(([email, [, role, label]]) => `<div class="srow${staffUser && staffUser.email === email ? ' me' : ''}"><span class="sav" aria-hidden="true">${esc(label[0])}</span><div><b>${esc(label)}${staffUser && staffUser.email === email ? ' <em>you</em>' : ''}</b><small>${esc(email)}</small><span class="scr">${Object.keys(ALLOW).filter(v => ALLOW[v].includes(role)).map(v => `<i>${esc(SCREEN[v])}</i>`).join('')}</span></div></div>`).join('')}</div></div>`;
  return `<section class="staff wrap"><div class="staff-head"><div><h1>Owner</h1><p>Today at a glance, what's selling, and control over the menu and tables.</p></div></div><div class="tabs">${tabs}</div>${body}</section>`;
}
let ownerCounted = false;
after.owner = () => {
  if (!ownerCounted && !reduced) {
    ownerCounted = true;
    $$('[data-count]').forEach(b => {
      const end = +b.dataset.count, m = b.dataset.money, t0 = performance.now();
      /* a frame's time can be earlier than t0, so clamp at 0 (it showed negative sales in Chrome), and always land on the real figure */
      const final = m ? money(end) : String(end);
      const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1100)), v = end * (1 - (1 - k) ** 3); b.textContent = m ? money(v) : Math.round(v); if (k < 1 && b.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
      setTimeout(() => { if (b.isConnected) b.textContent = final; }, 1250);
    });
  }
  const fill = () => $$('.bar .tr i, .spdbar i').forEach(i => i.style.width = i.dataset.w + '%');
  $('.view.still') ? fill() : requestAnimationFrame(() => setTimeout(fill, 60));
  $$('[data-ot]').forEach(b => b.addEventListener('click', () => { otab = b.dataset.ot; render(() => $(`[data-ot="${otab}"]`)?.focus({ preventScroll: true })); }));
  $('#copySum')?.addEventListener('click', async () => {
    const day = S.orders.filter(inDay), ok = day.filter(o => !CLOSED.includes(o.status) && !o.refunded), t = orderTotal, rf = day.filter(o => o.refunded);
    const sales = ok.reduce((a, o) => a + t(o), 0), got = ok.reduce((a, o) => a + t(o) - dueOf(o), 0), cash = ok.filter(o => o.paid && o.pay === 'cash').reduce((a, o) => a + t(o) - dueOf(o), 0);
    const cnt = {}; ok.forEach(o => o.items.forEach(l => cnt[l.name] = (cnt[l.name] || 0) + l.qty));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `- ${n}: ${c}`).join('\n');
    const txt = `Mitahara · today\nOrders: ${ok.length}\nSales: ${money(sales)} (cash ${money(cash)}, QR ${money(got - cash)}, not paid yet ${money(sales - got)})\nCancelled or rejected: ${day.filter(o => CLOSED.includes(o.status)).length}\nRefunded: ${rf.length} (${money(rf.reduce((a, o) => a + (o.refundAmt ?? tookOf(o)), 0))})\nMost ordered:\n${top}`;
    try { await navigator.clipboard.writeText(txt); toast('Summary copied'); } catch { openSheet(`<h2 id="sheetTitle">Today's summary</h2><p class="sub">Copying isn't allowed here, so select and copy it yourself.</p><pre class="sumtxt">${esc(txt)}</pre>`); }
  });
  if ($('#oq')) { filterOrders(); $('#oq').addEventListener('input', e => { OQ = e.target.value.trim().toLowerCase(); filterOrders(); }); }
  $('#menuBack')?.addEventListener('click', e => { if (armed(e.currentTarget)) act({ t: 'menuBack' }, () => toast('The original menu is back')); });
  $('#resetDemo')?.addEventListener('click', e => { if (!armed(e.currentTarget)) return; act({ t: 'reset' }, () => toast('Demo data reset')); });
  $('#aq')?.addEventListener('input', e => { const q = e.target.value.toLowerCase(); $$('.avail .mrow').forEach(l => l.hidden = !l.dataset.n.includes(q)); $$('.avail .mcat').forEach(c => c.hidden = !!q && !$$('.mrow', c).some(r => !r.hidden)); });
  { const p2 = $('#ndPrice2'), show = () => { $('#ndSizes').hidden = !p2.value && !$('#ndL1').value && !$('#ndL2').value; }; if (p2) { p2.addEventListener('input', show); show(); } }
  $$('[data-av]').forEach(c => c.addEventListener('change', () => { const on = c.checked, id = c.dataset.av; act({ t: 'stock', dish: id, level: on ? 'in' : 'out', ...(on && S.stock?.[id]?.qty === 0 ? { qty: null } : {}) }, () => toast((BY_ID[id]?.name || 'Dish') + (on ? ' is back on' : ' marked sold out')), r => { toast(r.error); refresh(); }); }));
  if ($('.qrc')) loadQR().then(() => $$('.qrc').forEach(el => { el.innerHTML = ''; const base = location.href.split('#')[0]; new window.QRCode(el, { text: base + '#table-' + el.dataset.q, width: 220, height: 220, colorDark: '#1f3b2a', colorLight: '#ffffff' }); })).catch(() => $$('.qrc').forEach(el => el.innerHTML = '<p class="muted">QR codes could not load. Check the internet, then open this tab again.</p>'));
};
let qrP;
function loadQR() { return qrP = qrP || new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = res; s.onerror = () => { qrP = null; s.remove(); rej(); }; document.head.append(s); }); }

/* keep "x min ago" fresh on staff screens */
setInterval(() => { if (['kitchen', 'counter'].includes(view) && sheet.hidden && canSee(view)) refresh(); }, 30000);

/* ================= live order pill on the menu ================= */
function livePill() {
  let el = $('#livepill');
  const o = S.orders.find(x => x.id === S.last);
  const show = view === 'menu' && o && !['SERVED', 'REJECTED', 'CANCELLED'].includes(o.status);
  if (!show) { el && el.classList.remove('on'); return; }
  if (!el) { el = document.createElement('a'); el.id = 'livepill'; el.className = 'livepill'; el.href = '#track'; document.body.append(el); }
  const f = FLOW.find(x => x[0] === o.status);
  el.innerHTML = `<span class="pulse-dot"></span><b>${o.id}</b><span>${f ? f[1] : ''}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  requestAnimationFrame(() => el.classList.add('on'));
}
addEventListener('hashchange', () => setTimeout(livePill, 50));
function hourChart(list, tot) {
  /* one column per clock hour, in time order, so an evening that runs past midnight stays together */
  const by = {}, hour = t => new Date(t).setMinutes(0, 0, 0);
  list.forEach(o => { const h = hour(o.created); by[h] = (by[h] || 0) + tot(o); });
  const hrs = Object.keys(by).map(Number); if (!hrs.length) return '<p class="muted">No orders yet</p>';
  const hi = Math.max(...hrs), lo = Math.max(Math.min(...hrs), hi - 23 * 3600000), cols = [];
  for (let h = lo; h <= hi; h += 3600000) cols.push(h);
  const max = Math.max(...cols.map(h => by[h] || 0));
  return `<div class="hours${cols.length > 12 ? ' long' : ''}">${cols.map(h => { const n = new Date(h).getHours(); return `<div class="hcol" title="${money(by[h] || 0)}"><span class="hv">${by[h] ? money(by[h]) : ''}</span><i style="--h:${Math.round((by[h] || 0) / max * 100)}%"></i><small>${(n % 12 || 12) + (n < 12 ? ' am' : ' pm')}</small></div>`; }).join('')}</div>`;
}

/* ================= kitchen display helpers ================= */
try { if (localStorage.getItem('ck-big') === '1') document.body.classList.add('big'); } catch {}
document.addEventListener('click', e => {
  const b = e.target.closest('#bigText'); if (!b) return;
  const on = document.body.classList.toggle('big'); b.setAttribute('aria-pressed', on);
  try { localStorage.setItem('ck-big', on ? '1' : '0'); } catch {}
});
setInterval(() => { const c = $('#kclock'); if (c) c.textContent = timeOf(Date.now()); }, 15000);

/* ================= jump to a section ================= */
{
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'fab'; fab.id = 'fab';
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>Sections</span>';
  document.body.append(fab);
  fab.addEventListener('click', () => {
    openSheet(`<h2 id="sheetTitle">Jump to a section</h2><p class="sub">${ITEMS.length} dishes, all vegetarian</p>
      <div class="jump">${GROUPS.map(g => `<div><b>${gIcon(g)}${esc(g)}</b>${MENU.filter(c => c.group === g).map(c => `<button type="button" data-j="${c.id}"><span>${esc(c.name)}</span><small>${c.items.length}</small></button>`).join('')}</div>`).join('')}</div>`,
    b => b.addEventListener('click', e => {
      const j = e.target.closest('[data-j]'); if (!j) return;
      sheetDone = () => { FQ = ''; FP = 'all'; if ($('#q')) { $('#q').value = ''; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'all')); applyFilter(); } const el = $(`.cat[data-cat="${j.dataset.j}"]`); jumpTo(el, el && el.closest('.grp')?.id); };
      closeSheet();
    }));
  });
  /* the same section list from a button at the start of the sticky section strip (used on phones, where a floating button covers dish names) */
  document.addEventListener('click', e => { if (e.target.closest('[data-allsec]')) fab.click(); });
  const sync2 = () => fab.classList.toggle('show', view === 'menu' && scrollY > innerHeight * .8);
  addEventListener('scroll', sync2, { passive: true }); addEventListener('hashchange', sync2);
}

/* ================= kitchen: tick dishes as they are plated ================= */
function tick(el) {
  const [id, ix] = el.dataset.tick.split(':'), o = S.orders.find(x => x.id === id); if (!o) return;
  act({ t: 'tick', id, ix: +ix, done: !o.items[+ix].done }, r => { if (r.all) toast('All dishes ready for table ' + o.table.slice(1) + '. Tap Mark ready.'); });
}
app.addEventListener('click', e => { const t = e.target.closest('[data-tick]'); if (t) tick(t); });
app.addEventListener('keydown', e => { const t = e.target.closest('[data-tick]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tick(t); } });

/* ================= owner: menu editor ================= */
const uid = p => p + '-' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
document.addEventListener('submit', e => {
  if (e.target.id === 'addCat') {
    e.preventDefault();
    const name = $('#ncName').value.trim(), group = $('#ncGroup').value;
    if (name.length < 2) { $('#ncErr').textContent = 'Please type a category name'; $('#ncName').focus(); return; }
    if (ALLCATS.some(c => c.name.toLowerCase() === name.toLowerCase())) { $('#ncErr').textContent = 'There is already a category with that name'; return; }
    const cid = uid('cat'); $('#ncErr').textContent = '';
    act({ t: 'addCat', cat: cid, name, group }, () => { if ($('#ncName')) $('#ncName').value = ''; if ($('#ndCat')) $('#ndCat').value = cid; toast(name + ' added. Now add dishes to it.'); }, r => { if ($('#ncErr')) $('#ncErr').textContent = r.error; else toast(r.error); });
  }
  if (e.target.id === 'addDish') {
    e.preventDefault();
    const catId = $('#ndCat').value, name = $('#ndName').value.trim(), p1 = Math.round(+$('#ndPrice').value), p2 = Math.round(+$('#ndPrice2').value);
    if (name.length < 2) { $('#ndErr').textContent = 'Please type the dish name'; $('#ndName').focus(); return; }
    if (!(p1 > 0)) { $('#ndErr').textContent = 'Please type a price above 0'; $('#ndPrice').focus(); return; }
    if (p1 > MAXP || p2 > MAXP) { $('#ndErr').textContent = 'The highest price is ' + money(MAXP); $(p1 > MAXP ? '#ndPrice' : '#ndPrice2').focus(); return; }
    if ($('#ndPrice2').value && !(p2 > 0)) { $('#ndErr').textContent = 'The second price has to be above 0'; return; }
    if (!ALLCATS.some(c => c.id === catId)) { $('#ndErr').textContent = 'Please choose a category'; $('#ndCat').focus(); return; }
    if (ALLCATS.find(c => c.id === catId)?.items.some(x => x.name.toLowerCase() === name.toLowerCase())) { $('#ndErr').textContent = 'That category already has a dish with this name'; $('#ndName').focus(); return; }
    const l1 = $('#ndL1').value.trim() || 'Half', l2 = $('#ndL2').value.trim() || 'Full';
    if (p2 > 0 && l1.toLowerCase() === l2.toLowerCase()) { $('#ndErr').textContent = 'The two sizes need different names'; $('#ndL1').focus(); return; }
    $('#ndErr').textContent = '';
    act({ t: 'addDish', dish: uid('dish'), cat: catId, name, price: p1, ...(p2 > 0 ? { variants: [{ label: l1, price: p1 }, { label: l2, price: p2 }] } : {}) }, () => {
      if ($('#ndName')) { ['ndName', 'ndPrice', 'ndPrice2', 'ndL1', 'ndL2'].forEach(k => { $('#' + k).value = ''; }); $('#ndSizes').hidden = true; }
      toast(name + ' added to the menu');
    }, r => { if ($('#ndErr')) $('#ndErr').textContent = r.error; else toast(r.error); });
  }
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-me]'); if (!b) return;
  const [what, id] = b.dataset.me.split(':');
  if (what === 'edit') {
    const it = BY_ID[id]; if (!it) return;
    openSheet(`<h2 id="sheetTitle">Edit dish</h2>
      <div class="field"><label for="edCat">Category</label><select id="edCat">${ALLCATS.map(c => `<option value="${c.id}" ${c.id === it.catId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="edName">Dish name</label><input id="edName" maxlength="60" value="${esc(it.name)}"></div>
      ${it.variants ? it.variants.map((v, k) => `<div class="guest2 two"><div class="field"><label for="edL${k}">Size ${k + 1} name</label><input id="edL${k}" maxlength="20" value="${esc(v.label)}"></div><div class="field"><label for="edP${k}">Price ₹</label><input id="edP${k}" type="number" inputmode="numeric" min="1" value="${v.price}"></div></div>`).join('') : `<div class="field"><label for="edP">Price ₹</label><input id="edP" type="number" inputmode="numeric" min="1" value="${it.price}"></div>`}
      <p class="err" id="edErr" role="alert"></p>
      <div class="sheet-foot"><button class="btn ghost" type="button" id="edDel">Delete dish</button><button class="btn" type="button" id="edSave">Save</button></div>`,
    sb => sb.addEventListener('click', ev => {
      if (ev.target.closest('#edDel')) { if (ITEMS.length < 2) { $('#edErr').textContent = 'The menu needs at least one dish'; return; } if (!armed(ev.target.closest('#edDel'))) return; sheetDone = () => act({ t: 'delDish', dish: id }, () => toast(it.name + ' deleted')); return closeSheet(); }
      if (!ev.target.closest('#edSave')) return;
      const name = $('#edName').value.trim();
      if (name.length < 2) { $('#edErr').textContent = 'Please type the dish name'; return; }
      const catId = $('#edCat').value;
      if (!ALLCATS.some(c => c.id === catId)) { $('#edErr').textContent = 'That category was just deleted. Please choose another.'; return; }
      if ((catId !== it.catId || name !== it.name) && ALLCATS.find(c => c.id === catId)?.items.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) { $('#edErr').textContent = 'That category already has a dish with this name'; return; }
      let change;
      if (it.variants) { const vs = it.variants.map((v, k) => ({ label: $('#edL' + k).value.trim(), price: Math.round(+$('#edP' + k).value) })); if (vs.some(v => !(v.price > 0))) { $('#edErr').textContent = 'Every price has to be above 0'; return; } if (vs.some(v => v.price > MAXP)) { $('#edErr').textContent = 'The highest price is ' + money(MAXP); return; } if (vs.some(v => !v.label) || new Set(vs.map(v => v.label.toLowerCase())).size < vs.length) { $('#edErr').textContent = 'Every size needs its own name'; return; } change = { variants: vs }; }
      else { const pr = Math.round(+$('#edP').value); if (!(pr > 0)) { $('#edErr').textContent = 'Please type a price above 0'; return; } if (pr > MAXP) { $('#edErr').textContent = 'The highest price is ' + money(MAXP); return; } change = { price: pr }; }
      sheetDone = () => act({ t: 'editDish', dish: id, cat: catId, name, ...change }, () => toast(name + ' saved'));
      closeSheet();
    }));
  }
  if (what === 'rencat') {
    const c = ALLCATS.find(x => x.id === id); if (!c) return;
    openSheet(`<h2 id="sheetTitle">Edit category</h2><div class="field"><label for="rcName">Category name</label><input id="rcName" maxlength="40" value="${esc(c.name)}"></div>
      <div class="field"><label for="rcGroup">Menu section</label><select id="rcGroup">${ALLGROUPS.map(g => `<option ${g === c.group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div><p class="err" id="rcErr" role="alert"></p>
      <div class="sheet-foot"><button class="btn" type="button" id="rcSave">Save</button></div>`,
    sb => sb.addEventListener('click', ev => {
      if (!ev.target.closest('#rcSave')) return;
      const name = $('#rcName').value.trim(); if (name.length < 2) { $('#rcErr').textContent = 'Please type a name'; return; }
      if (ALLCATS.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) { $('#rcErr').textContent = 'There is already a category with that name'; return; }
      const group = $('#rcGroup').value;
      sheetDone = () => act({ t: 'editCat', cat: id, name, group }, () => toast(name + ' saved'));
      closeSheet();
    }));
  }
  if (what === 'delcat') {
    const c = ALLCATS.find(x => x.id === id);
    if (MENU.length === 1 && c && c.items.length) return toast('The menu needs at least one category with dishes');
    if (!armed(b)) return;
    act({ t: 'delCat', cat: id }, () => toast((c ? c.name : 'Category') + ' deleted'));
  }
});

/* ================= table requests ================= */
app.addEventListener('click', e => {
  const a = e.target.closest('[data-ask]');
  if (a) {
    const o = S.orders.find(x => x.id === (a.closest('[data-order]')?.dataset.order || S.last));
    const table = askTable(o); if (!table) return tableSheet();
    act({ t: 'ask', table, what: a.dataset.ask }, () => toast(a.dataset.ask === BILL ? 'The counter knows table ' + table.slice(1) + ' needs the bill' : 'The counter has your request'));
    return;
  }
  if (e.target.closest('[data-unask]')) { const t = S.orders.find(x => x.id === e.target.closest('[data-order]').dataset.order)?.table; if (t) act({ t: 'unask', table: t }, () => toast('No hurry. Ask again when you are ready.')); return; }
  const dn = e.target.closest('[data-done]');
  if (dn) act({ t: 'done', ask: dn.dataset.done }, () => toast('Request cleared'));
});

/* ================= swipe sheet down to close ================= */
{
  let y0 = null, dy = 0;
  const panel = $('.sheet-panel');
  panel.addEventListener('touchstart', e => { if (panel.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; panel.style.transition = 'none'; }, { passive: true });
  panel.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) panel.style.transform = `translateY(${dy}px)`; }, { passive: true });
  /* the phone can take over a swipe half way (a call, its own gesture): put the sheet back */
  panel.addEventListener('touchcancel', () => { if (y0 === null) return; y0 = null; panel.style.transform = panel.style.transition = ''; });
  panel.addEventListener('touchend', () => {
    if (y0 === null) return; y0 = null; panel.style.transition = 'transform .35s cubic-bezier(.22,1,.36,1)';
    if (dy > 110) { panel.style.animation = 'none'; panel.style.transform = 'translateY(100%)'; closeSheet(); }
    else { panel.style.transform = ''; setTimeout(() => panel.style.transition = '', 360); }
  });
}
/* scroll progress */
{
  const bar = document.createElement('i'); bar.className = 'progress'; $('#topbar').append(bar);
  addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; }, { passive: true });
}

/* ================= boot ================= */
route();
livePill();
if (API) { poll(); setTimeout(netBar, 2500); }
const ready = () => document.body.classList.add('ready');
/* the hello animation plays once per visit; after that the page opens almost at once */
let seen = false; try { seen = !!sessionStorage.getItem('ck-seen'); sessionStorage.setItem('ck-seen', '1'); } catch {}
const minShow = () => reduced ? 0 : Math.max(0, (seen ? 250 : 900) - performance.now());
const fl = $('#fonts'), css = new Promise(r => { if (!fl || fl.media === 'all') return r(); fl.addEventListener('load', r); fl.addEventListener('error', r); });
css.then(() => document.fonts && document.fonts.ready).then(() => setTimeout(ready, minShow()));
setTimeout(ready, 2000);
}

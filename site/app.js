{
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const timeOf = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m + ' min ago'; };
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
const BASE = window.CK_MENU.map(c => ({
  ...c,
  items: c.items.split(';').map(s => {
    let [name, price, labels, choices] = s.split('|');
    let tag = '';
    if (name.includes('#')) [name, tag] = name.split('#');
    const prices = price.split('/').map(Number);
    const item = { id: c.id + '-' + slug(name), name, cat: c.name, catId: c.id, group: c.group, price: prices[0], tag, note: window.CK_NOTES[name] || '' };
    if (prices.length > 1) item.variants = labels.split('/').map((l, k) => ({ label: l, price: prices[k] }));
    if (choices) item.choices = choices.split('/');
    return item;
  }),
}));
let MENU, ITEMS, BY_ID, GROUPS, ALLCATS;
function buildMenu(E = {}) {
  const rm = E.rm || {}, ch = E.ch || {}, cn = E.cn || {}, rmCat = E.rmCat || {};
  const cats = BASE.map(c => ({ ...c, items: c.items.slice() }))
    .concat((E.cats || []).map(c => ({ id: c.id, name: c.name, group: c.group, items: [], custom: true })));
  cats.forEach(c => { if (cn[c.id]) c.name = cn[c.id]; });
  (E.items || []).forEach(it => { const c = cats.find(x => x.id === it.catId); if (c) c.items.push({ tag: '', note: '', ...it, custom: true }); });
  cats.forEach(c => {
    c.items = c.items.filter(i => !rm[i.id]).map(i => {
      const o = { ...i, cat: c.name, catId: c.id, group: c.group }, x = ch[i.id];
      if (x) { if (x.name) o.name = x.name; if (x.variants) { o.variants = x.variants; o.price = x.variants[0].price; } else if (x.price != null) o.price = x.price; }
      return o;
    });
  });
  ALLCATS = cats.filter(c => !rmCat[c.id]);
  MENU = ALLCATS.filter(c => c.items.length);
  ITEMS = MENU.flatMap(c => c.items);
  BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  GROUPS = [...new Set(MENU.map(c => c.group))];
}
buildMenu();
const ALLGROUPS = [...new Set(BASE.map(c => c.group))];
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
const TABLES = window.CK_TABLES.map(([id, area]) => ({ id, n: +id.slice(1), area }));

/* ================= store (one browser, shared across tabs) ================= */
const KEY = 'ck-courtyard-demo-v2';
let S;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch {} };
function seed() {
  const now = Date.now(), m = 60000;
  const mk = (id, t, mins, status, pay, paid, items, note = '') => ({
    id, table: t, area: TABLES.find(x => x.id === t).area, created: now - mins * m, status, pay, paid, note, sample: true,
    ...(status === 'SERVED' ? { t_SERVED: now - mins * m + (14 + (mins % 13)) * m } : {}),
    items: items.map(([nm, q, v]) => { const it = ITEMS.find(x => x.name === nm); const vv = v && it.variants ? it.variants.find(x => x.label === v) : null; return { id: it.id, name: it.name, qty: q, variant: vv ? vv.label : '', choice: '', price: vv ? vv.price : it.price, note: '' }; }),
  });
  const st = {
    seq: 107, out: {}, table: null, cart: [], mine: [], asks: [{ id: 1, table: 'T4', what: 'Bring the bill', at: now - 2 * m, sample: true }],
    orders: [
      mk('MT-101', 'T7', 96, 'SERVED', 'cash', true, [['Dahi ke Sholay', 1], ['Paneer Tikka', 1], ['Butter Naan', 4], ['Dal Makhani', 1]]),
      mk('MT-102', 'T2', 71, 'SERVED', 'online', true, [['Veg Hyderabadi Biryani', 2], ['Boondi Raita', 2], ['Virgin Mojito', 2]]),
      mk('MT-103', 'T10', 42, 'SERVED', 'cash', true, [['Corn Crispy / Chilly', 1], ['Hakka Noodles', 1], ['Veg Manchow Soup', 2], ['Oreo Shake', 2, 'Thick']]),
      mk('MT-104', 'T4', 18, 'READY', 'cash', false, [['Paneer Butter Masala', 1], ['Garlic Naan', 3], ['Jeera Rice', 1, 'Full']]),
      mk('MT-105', 'T8', 9, 'PREPARING', 'online', true, [['Paneer Lawabdar', 1], ['Lachha Paratha', 2], ['Fresh Lime', 2, 'Soda']], 'Less spicy please'),
      mk('MT-106', 'T11', 3, 'PENDING', 'cash', false, [['Sizzling Brownie with Ice-cream', 1], ['Kiwi Delight', 2]]),
    ],
  };
  st.orders.forEach((o, i) => { o.name = ['Rohit', 'Priya', 'Anil', 'Sneha', 'Vikas', 'Kavya'][i]; o.phone = '98765 4321' + i; });
  return st;
}
S = load() || seed();
buildMenu(S.edits || {});
let menuSig = JSON.stringify(S.edits || {});
if (!S.mine) S.mine = [];
save();
const bc = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
function pull() { const f = load(); if (!f) return; for (const k of ['orders', 'seq', 'out', 'edits', 'stock', 'asks']) S[k] = f[k]; }
function commit(msg) { save(); bc?.postMessage(msg || 'sync'); renderCartbar(); refresh(); }
function sync() { const n = load(); if (n) { const keep = { cart: S.cart, table: S.table, mine: S.mine, last: S.last, locked: S.locked, guest: S.guest };
  const before = new Set(S.orders.flatMap(o => [o.id + o.status, o.cancelReq ? o.id + 'REQ' + o.cancelReq.at : '', o.cancelReq && o.cancelReq.status === 'declined' ? o.id + 'DEC' : '']));
  S = Object.assign(n, keep);
  const sig = JSON.stringify(S.edits || {}), menuChanged = sig !== menuSig;
  if (menuChanged) { menuSig = sig; buildMenu(S.edits || {}); }
  const fresh = S.orders.filter(o => !before.has(o.id + o.status));
  if (view === 'kitchen' && canSee('kitchen')) fresh.filter(o => o.status === 'APPROVED').forEach(o => { chime(); toast('New ticket for table ' + o.table.slice(1)); });
  if (view === 'counter' && canSee('counter')) fresh.filter(o => o.status === 'PENDING').forEach(o => { chime(); toast('New order from table ' + o.table.slice(1)); });
  const reqNew = S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open' && !before.has(o.id + 'REQ' + o.cancelReq.at));
  if (ALLOW[view] && canSee(view)) reqNew.forEach(o => { chime(); toast('Table ' + o.table.slice(1) + ' asked to cancel ' + o.id); });
  const mine = S.orders.find(o => o.id === S.last);
  if (mine && mine.cancelReq && mine.cancelReq.status === 'declined' && !before.has(mine.id + 'DEC') && (view === 'menu' || view === 'track')) toast('The restaurant could not cancel your order');
  const mineNow = fresh.find(o => o.id === S.last);
  if (mineNow && (view === 'menu' || view === 'track')) { const f = FLOW.find(x => x[0] === mineNow.status); toast(f ? 'Your order: ' + f[1].toLowerCase() : 'Your order was updated'); try { navigator.vibrate && navigator.vibrate([10, 40, 10]); } catch {} if (mineNow.status === 'SERVED') setTimeout(confetti, 300); }
  if (view === 'kitchen' && canSee('kitchen')) fresh.filter(o => o.status === 'CANCELLED').forEach(o => toast('Table ' + o.table.slice(1) + ' order was cancelled'));
  if (menuChanged && view === 'menu') { const y = scrollY; render(); scrollTo(0, y); livePill(); } else refresh(); } }
bc && (bc.onmessage = sync);
addEventListener('storage', e => e.key === KEY && sync());

/* ================= toast ================= */
let tt;
function toast(t, undo) {
  const el = $('#toast'); el.textContent = t; el.classList.toggle('act', !!undo);
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.className = 'undo'; b.textContent = 'Undo'; b.addEventListener('click', () => { el.classList.remove('on', 'act'); clearTimeout(tt); undo(); }, { once: true }); el.append(' ', b); }
  el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on', 'act'), undo ? 4500 : 2400);
}

/* ================= sheet ================= */
const sheet = $('#sheet');
let sheetDone = null, lastFocus = null;
function openSheet(html, after) {
  lastFocus = document.activeElement;
  const fresh = document.createElement('div'); fresh.id = 'sheetBody'; $('#sheetBody').replaceWith(fresh);
  fresh.innerHTML = html;
  sheet.hidden = false; sheet.classList.remove('closing');
  document.body.style.overflow = 'hidden';
  after && after($('#sheetBody'));
  setTimeout(() => ($('#sheetBody [autofocus]') || $('.sheet-x')).focus({ preventScroll: true }), 60);
}
function closeSheet() {
  if (sheet.hidden) return;
  sheet.classList.add('closing');
  setTimeout(() => { sheet.hidden = true; sheet.classList.remove('closing'); document.body.style.overflow = ''; lastFocus?.focus?.({ preventScroll: true }); if (sheetDone) { const f = sheetDone; sheetDone = null; f(); } }, reduced ? 0 : 300);
}
sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Tab' || sheet.hidden) return;
  const f = $$('.sheet-panel button, .sheet-panel input, .sheet-panel textarea, .sheet-panel [tabindex]').filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ================= stock ================= */
// level: in, low or out; qty: optional count that counts down as guests order
function stockOf(id) {
  const st = (S.stock || {})[id] || {};
  if ((S.out || {})[id] || st.level === 'out') return { lv: 'out', qty: st.qty ?? null };
  if (st.qty != null) return { lv: st.qty <= 0 ? 'out' : st.qty <= 5 || st.level === 'low' ? 'low' : 'in', qty: st.qty };
  return { lv: st.level === 'low' ? 'low' : 'in', qty: null };
}
const isOut = id => stockOf(id).lv === 'out';
function setStock(id, patch) {
  pull(); S.stock = S.stock || {}; S.out = S.out || {};
  const st = { ...(S.stock[id] || {}), ...patch };
  if (st.qty === '' || st.qty == null || Number.isNaN(st.qty)) delete st.qty;
  if (st.level === 'out') S.out[id] = true; else delete S.out[id];
  if (st.qty != null && st.qty > 0 && st.level === 'out') { st.level = 'in'; delete S.out[id]; }
  S.stock[id] = st; save(); bc?.postMessage('sync');
}

/* ================= cart ================= */
const cartCount = () => S.cart.reduce((a, l) => a + l.qty, 0);
const cartTotal = () => S.cart.reduce((a, l) => a + l.qty * l.price, 0);
function addToCart(item, variant = '', choice = '', qty = 1, note = '', from) {
  const sk = stockOf(item.id);
  if (sk.lv === 'out') { toast(item.name + ' is out of stock'); return; }
  if (sk.qty != null) { const have = S.cart.filter(l => l.id === item.id).reduce((a, l) => a + l.qty, 0); if (have + qty > sk.qty) { toast('Only ' + sk.qty + ' ' + item.name + ' left'); qty = sk.qty - have; if (qty <= 0) return; } }
  const price = variant ? item.variants.find(v => v.label === variant).price : item.price;
  const key = [item.id, variant, choice, note].join('|');
  const ex = S.cart.find(l => l.key === key);
  if (ex) ex.qty = Math.min(20, ex.qty + qty); else S.cart.push({ key, id: item.id, name: item.name, variant, choice, note, price, qty });
  save(); renderCartbar(); updateRow(item.id);
  if (from) { flyFrom(from); ripple(from); }
  try { navigator.vibrate && navigator.vibrate(8); } catch {}
  addedLabel(item.name);
  const c = $('#cbCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
}
function changeLine(key, d) {
  const l = S.cart.find(x => x.key === key); if (!l) return;
  if (d > 0) { const sk = stockOf(l.id), have = S.cart.filter(x => x.id === l.id).reduce((a, x) => a + x.qty, 0); if (sk.lv === 'out' || (sk.qty != null && have + d > sk.qty)) { toast(sk.lv === 'out' ? l.name + ' is out of stock' : 'Only ' + sk.qty + ' ' + l.name + ' left'); return; } }
  l.qty += d;
  if (l.qty <= 0) {
    /* taking the last one out is easy to do by mistake on a phone, so offer Undo for a few seconds */
    const at = S.cart.indexOf(l); S.cart = S.cart.filter(x => x !== l);
    toast(l.name + ' removed', () => { if (S.cart.some(x => x.key === l.key)) return; l.qty = 1; S.cart.splice(Math.min(at, S.cart.length), 0, l); save(); renderCartbar(); updateRow(l.id); if (!sheet.hidden && $('#oNote')) { const n = $('#oNote').value; cartSheet(); $('#oNote').value = n; } });
  }
  save(); renderCartbar(); updateRow(l.id);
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
  const row = ev.target?.closest?.('.row'); if (!row) return;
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
      <div class="demoacc"><b>Demo logins for this preview</b>${Object.entries(ACCOUNTS).filter(([, a]) => ALLOW[v].includes(a[1])).map(([e, a]) => `<button type="button" data-fill="${e}">${a[2]}: ${e} · ${a[0]}</button>`).join('')}
      <small>Owner opens every staff screen. On the live site, logins are checked on the server, like Sip and Smile.</small></div>
    </form>`}
  </div></section>`;
}
function renderStaffNav() {
  const nav = $('#staffnav'), isStaff = !!ALLOW[view];
  nav.hidden = !(isStaff && staffUser);
  if (nav.hidden) { nav.innerHTML = ''; return; }
  nav.innerHTML = Object.keys(ALLOW).filter(v => ALLOW[v].includes(staffUser.role)).map(v => `<a href="#${v}" class="${v === view ? 'on' : ''}">${v[0].toUpperCase() + v.slice(1)}</a>`).join('') + '<button type="button" class="logout" data-logout>Log out</button><span class="views-pill" aria-hidden="true"></span>';
  requestAnimationFrame(movePill);
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'loginForm') return;
  e.preventDefault();
  const em = $('#lEmail').value.trim().toLowerCase(), pw = $('#lPass').value, acc = ACCOUNTS[em];
  if (!acc || acc[0] !== pw) { $('#lErr').textContent = 'That email and password don\'t match a staff account.'; $('.lcard').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 320 }); return; }
  if (!ALLOW[view].includes(acc[1])) { $('#lErr').textContent = 'This account can\'t open the ' + SCREEN[view].toLowerCase() + '.'; return; }
  staffUser = { email: em, role: acc[1], label: acc[2] };
  try { sessionStorage.setItem('ck-staff', JSON.stringify(staffUser)); } catch {}
  toast('Logged in as ' + acc[2]); renderStaffNav(); render();
});
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fill]');
  if (f) { $('#lEmail').value = f.dataset.fill; $('#lPass').value = ACCOUNTS[f.dataset.fill][0]; $('#lPass').focus(); return; }
  if (e.target.closest('[data-logout]')) { staffUser = null; try { sessionStorage.removeItem('ck-staff'); } catch {} toast('Logged out'); renderStaffNav(); render(); }
});

/* ================= router ================= */
let view = 'menu';
const app = $('#app');
function route() {
  let h = location.hash.slice(1) || 'menu';
  const t = h.match(/^table-(\d+)$/);
  let force = false;
  if (t && TABLES.some(x => x.n === +t[1])) { S.table = 'T' + t[1]; S.locked = true; save(); toast('Welcome to table ' + t[1]); h = 'menu'; force = true; }
  if (!['menu', 'track', 'kitchen', 'counter', 'stock', 'owner'].includes(h)) h = 'menu';
  const changed = force || h !== view || !app.firstChild;
  /* a sheet (cart, dish, sections) left open must not cover the next screen */
  if (h !== view && !sheet.hidden && !sheet.classList.contains('closing')) closeSheet();
  view = h;
  document.body.classList.toggle("staff", !!ALLOW[h]); renderStaffNav();
  if (changed) { render(); scrollTo({ top: 0, behavior: 'instant' }); }
  renderCartbar();
}
function movePill() {
  const on = $('.views a.on'), p = $('.views-pill'); if (!on) return;
  p.style.width = on.offsetWidth + 'px'; p.style.transform = `translateX(${on.offsetLeft - 4}px)`;
}
addEventListener('hashchange', route);
addEventListener('resize', () => { movePill(); moveInd(); });

function render() {
  const go = () => {
    if (!canSee(view)) { app.innerHTML = '<div class="view">' + vLogin(view) + '</div>'; setTimeout(() => $('#lEmail')?.focus(), 80); return; }
    app.innerHTML = '<div class="view">' + ({ menu: vMenu, track: vTrack, kitchen: vKitchen, counter: vCounter, stock: vStock, owner: vOwner }[view])() + '</div>';
    after[view] && after[view]();
  };
  document.startViewTransition && !reduced ? document.startViewTransition(go) : go();
}
function refresh() {
  if (view === 'menu') { $$('.row').forEach(r => updateRow(r.dataset.id)); livePill(); return; }
  if (!canSee(view)) return;
  const y = scrollY;
  const before = {}; $$('.ocard[data-o]').forEach(c => before[c.dataset.o] = c.getBoundingClientRect());
  const go = () => {
    app.innerHTML = '<div class="view still">' + ({ menu: vMenu, track: vTrack, kitchen: vKitchen, counter: vCounter, stock: vStock, owner: vOwner }[view])() + '</div>';
    after[view] && after[view]();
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
  const sub = it.variants ? it.variants.map(v => v.label).join(' / ') : it.choices ? it.choices.join(' · ') : '';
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
  const n = t.firstElementChild; n.style.cssText = r.style.cssText; r.replaceWith(n);
  if (FQ || FP !== 'all') { n.hidden = !matchRow(id); markName(n); }
}
function vMenu() {
  const tb = S.table ? TABLES.find(t => t.id === S.table) : null;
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
        <a class="btn sun" href="#m-${slug(GROUPS[0])}">See the menu <svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
        ${S.locked && tb ? `<span class="chip lockchip">${ICON.lock} Table ${tb.n}</span>` : `<button class="btn ghost" type="button" data-table>${tb ? 'Table ' + tb.n + ' · change' : 'Choose your table'}</button>`}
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
      <div><b>${tb ? 'Table ' + tb.n + ' · ' + esc(tb.area) : 'Which table are you at?'}</b><small>${tb ? (S.locked ? 'Orders from this phone go to this table' : 'You can change it until you place your first order') : 'Scan the QR on your table, or pick it here'}</small></div>
      <span class="toolbar" style="position:relative;z-index:1">${S.last && S.orders.some(o => o.id === S.last) ? '<a class="btn sun" href="#track">Track order</a>' : ''}${S.locked && tb ? `<span class="chip lockchip light">${ICON.lock} Locked</span>` : `<button class="btn light" type="button" data-table>${tb ? 'Change' : 'Pick table'}</button>`}</span>
    </div>
  </section>

  <div class="menunav" id="menunav">
    <div class="wrap">
      <div class="searchrow"><label class="search">${ICON.search}<span class="sr">Search the menu</span><input id="q" type="search" placeholder="Search ${ITEMS.length} dishes, like paneer or mojito" autocomplete="off"></label></div>
      <div class="pills" role="group" aria-label="Quick filters">${PILLS.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${FP === k}">${l}</button>`).join('')}</div>
      <div class="catrow"><button type="button" class="allsec" data-allsec aria-label="All sections"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button><div class="cats" id="cats">${GROUPS.map(g => `<button type="button" data-g="m-${slug(g)}">${gIcon(g)}${esc(g)}</button>`).join('')}<span class="ind" aria-hidden="true"></span></div></div>
    </div>
  </div>

  <section class="menu wrap" id="menu">
    ${GROUPS.map(g => `<div class="grp ${g === 'Mitahara specials' ? 'special' : ''}" id="m-${slug(g)}">
      <h2 class="reveal">${gIcon(g)}${esc(g)}</h2>
      <div class="grid">${MENU.filter(c => c.group === g).map(c => `<div class="cat reveal" data-cat="${c.id}"><h3>${esc(c.name)}<small>${c.items.length} dishes</small></h3>${c.items.map((it, i) => rowHTML(it).replace('<div class="row', `<div style="--i:${Math.min(i, 14)}" class="row`)).join('')}</div>`).join('')}</div>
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
      <div><h3>How ordering works</h3><p>Order from your table, the counter confirms it, the kitchen cooks it, and you pay at the counter or online.</p></div>
      <p class="small"><b>Demo only, made by Ayush.</b> Courtyard Kitchen is a sample QR table-ordering system made to show Mitahara. It is not the restaurant's official website, and it takes no real orders or payments. Prices are from the restaurant's menu photos, Sep 2024.</p>
    </div>
  </footer>`;
}
after.menu = () => {
  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => io.observe(el));
  // scroll spy
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !jumping) setCat(e.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('.grp').forEach(g => spy.observe(g));
  setCat('m-' + slug(GROUPS[0]));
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
let LOOSE = false, QW = [];
function matchRow(id) {
  const it = BY_ID[id];
  const okQ = !FQ || it.name.toLowerCase().includes(FQ) || it.cat.toLowerCase().includes(FQ) || (LOOSE && QW.length > 0 && QW.every(q => loose(id).some(w => wordHit(q, w))));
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
  const nav = $('#menunav'), top = $('#topbar');
  const offset = (top ? top.offsetHeight : 60) + (nav ? nav.offsetHeight : 0) + 6;
  const target = () => Math.max(0, el.getBoundingClientRect().top + scrollY - offset);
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
  $$('#cats button').forEach(b => b.classList.toggle('on', b.dataset.g === id));
  moveInd();
}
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
    $('#topbar').classList.toggle('scrolled', scrollY > 8);
    const h = $('.hero-img'); if (h && !reduced && scrollY < 900) h.style.setProperty('--py', scrollY * .35 + 'px');
  });
}, { passive: true });

/* ================= guest: choose table, customize, cart, checkout ================= */
function tableSheet(then) {
  openSheet(`<h2 id="sheetTitle">Where are you sitting?</h2><p class="sub">Each table has its own QR code. In this demo, tap your table.</p>
    <div class="tables">${TABLES.map(t => `<button type="button" data-t="${t.id}" class="${S.table === t.id ? 'on' : ''}"><b>Table ${t.n}</b><small>${esc(t.area)}</small></button>`).join('')}</div>`,
  b => b.addEventListener('click', e => {
    const x = e.target.closest('[data-t]'); if (!x) return;
    S.table = x.dataset.t; save(); sheetDone = () => { then ? then() : null; if (view === 'menu') { const y = scrollY; render(); scrollTo(0, y); } renderCartbar(); toast('Table ' + S.table.slice(1) + ' selected'); };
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
        sheetDone = () => { addToCart(it, v, c, qty, note, ev); toast(it.name + ' added'); };
        closeSheet();
      }
    });
  });
}
function cartSheet() {
  if (!S.cart.length) { closeSheet(); return; }
  const tb = TABLES.find(t => t.id === S.table);
  const html = `<h2 id="sheetTitle">Your order</h2><p class="sub">${tb ? 'Table ' + tb.n + ' · ' + esc(tb.area) : 'No table chosen yet'}</p>
    <div class="lines">${S.cart.map(l => `<div class="line"><span class="nm">${esc(l.name)}<small>${esc([l.variant, l.choice, l.note].filter(Boolean).join(' · ') || money(l.price) + ' each')}</small></span><span class="lp">${money(l.price * l.qty)}</span>
      <span class="qty"><button type="button" data-l="${esc(l.key)}" data-d="-1" aria-label="One less ${esc(l.name)}">−</button><b>${l.qty}</b><button type="button" data-l="${esc(l.key)}" data-d="1" aria-label="One more ${esc(l.name)}">+</button></span></div>`).join('')}</div>
    <div class="guest2"><div class="field"><label for="gName">Your name</label><input id="gName" autocomplete="name" maxlength="40" required placeholder="Name for the order" value="${esc(S.guest?.name || '')}"><span class="err" id="eName"></span></div>
    <div class="field"><label for="gPhone">Mobile number</label><input id="gPhone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" required placeholder="10-digit mobile" value="${esc(S.guest?.phone || '')}"><span class="err" id="ePhone"></span></div></div>
    <div class="field"><label for="oNote">Note for the whole order</label><textarea id="oNote" rows="2" maxlength="160" placeholder="Serve the starters first…"></textarea></div>
    <div class="field"><label>How will you pay?</label><div class="pay opts" style="margin:0">
      <label class="opt"><span style="display:flex;gap:12px;align-items:center"><input type="radio" name="p" value="cash" checked><span class="dot"></span><span class="pi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18v10H3zM7 12h.01M17 12h.01"/><circle cx="12" cy="12" r="2.5"/></svg>Cash at counter</span></span></label>
      <label class="opt"><span style="display:flex;gap:12px;align-items:center"><input type="radio" name="p" value="online"><span class="dot"></span><span class="pi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v18H8zM11 18h2"/></svg>Pay online</span></span></label></div></div>
    <p class="err" id="stockErr" role="alert"></p>
    <div class="sum"><div><span>Items (${cartCount()})</span><span>${money(cartTotal())}</span></div><div class="tot"><span>To pay</span><span>${money(cartTotal())}</span></div></div>
    <div class="sheet-foot"><button class="btn sun" type="button" id="place">${tb ? 'Place order · ' + money(cartTotal()) : 'Choose table and place order'}</button></div>`;
  const keepNote = $('#oNote')?.value || '';
  const isOpen = !sheet.hidden;
  if (isOpen) { $('#sheetBody').innerHTML = html; $('#oNote').value = keepNote; return; }
  setTimeout(() => $('#sheetBody').addEventListener('input', e => { if (e.target.id === 'gName' || e.target.id === 'gPhone') { S.guest = { name: $('#gName').value, phone: $('#gPhone').value }; save(); } }), 0);
  openSheet(html, b => b.addEventListener('click', e => {
    const d = e.target.closest('[data-d]');
    if (d) { const note = $('#oNote').value; changeLine(d.dataset.l, +d.dataset.d); if (!S.cart.length) return closeSheet(); cartSheet(); $('#oNote').value = note; }
    if (e.target.closest('#place')) {
      if (!S.table) { const note = $('#oNote').value; sheetDone = () => tableSheet(() => setTimeout(() => { cartSheet(); $('#oNote').value = note; }, 50)); return closeSheet(); }
      pull();
      const badStock = [...new Set(S.cart.filter(l => { const sk = stockOf(l.id); const have = S.cart.filter(x => x.id === l.id).reduce((a, x) => a + x.qty, 0); return !BY_ID[l.id] || sk.lv === 'out' || (sk.qty != null && have > sk.qty); }).map(l => l.name))];
      if (badStock.length) { $('#stockErr').textContent = badStock.join(', ') + (badStock.length > 1 ? ' are' : ' is') + ' no longer available in that amount. Please change your order.'; $('#stockErr').scrollIntoView({ block: 'nearest' }); return; }
      const nm = $('#gName').value.trim(), ph = $('#gPhone').value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      $('#eName').textContent = nm.length < 2 ? 'Please add your name' : '';
      $('#ePhone').textContent = /^[6-9]\d{9}$/.test(ph) ? '' : 'Please add a 10-digit mobile number';
      $('#gName').toggleAttribute('aria-invalid', nm.length < 2); $('#gPhone').toggleAttribute('aria-invalid', !/^[6-9]\d{9}$/.test(ph));
      const bad = $('#sheetBody [aria-invalid]'); if (bad) { bad.focus(); bad.closest('.field').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
      S.guest = { name: nm, phone: ph.slice(0, 5) + ' ' + ph.slice(5) };
      placeOrder($('input[name=p]:checked').value, $('#oNote').value.trim());
    }
  }));
}
function placeOrder(pay, note) {
  pull();
  const id = 'MT-' + (++S.seq);
  const t = TABLES.find(x => x.id === S.table);
  S.locked = true;
  S.orders.push({ id, table: S.table, area: t.area, created: Date.now(), status: 'PENDING', pay, paid: pay === 'online', note, name: S.guest.name, phone: S.guest.phone, items: S.cart.map(l => ({ id: l.id, name: l.name, qty: l.qty, variant: l.variant, choice: l.choice, price: l.price, note: l.note })) });
  S.stock = S.stock || {};
  S.cart.forEach(l => { const st = S.stock[l.id]; if (st && st.qty != null) { st.qty = Math.max(0, st.qty - l.qty); } });
  S.mine.push(id); S.last = id; S.cart = [];
  sheetDone = () => { location.hash = 'track'; toast('Order ' + id + ' placed'); setTimeout(confetti, 250); };
  commit('order'); closeSheet();
}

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
  ['PENDING', 'Order received', 'The counter is checking it'],
  ['APPROVED', 'Sent to the kitchen', 'The kitchen has your ticket'],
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
  return `<section class="track wrap">${switcher}<div class="ticket">
    <div class="ticket-top"><i class="tprog" style="--p:${rej ? 0 : Math.max(.08, r / (FLOW.length - 1))}"></i><h1>${canc ? 'Order cancelled' : rej ? 'Order not accepted' : o.status === 'SERVED' ? 'Enjoy your meal' : 'Order ' + o.id}</h1><p>${o.name ? esc(o.name) + ' · ' : ''}Table ${o.table.slice(1)} · ${esc(o.area)} · placed ${timeOf(o.created)}</p>${HILLS(true)}</div>
    <div class="ticket-body">
      <ol class="steps">${FLOW.map((f, i) => `<li class="${rej ? (i === 0 ? 'no' : '') : i < r || (i === r && o.status === 'SERVED') ? 'done' : i === r ? 'now' : ''}${lastRank[o.id] !== undefined && lastRank[o.id] !== r && (i === r || i === r - 1) ? ' just' : ''}"><span class="bub">${ICON.check}</span><span><b>${f[1]}</b><small>${rej && i === 0 ? (canc ? (o.cancelledBy === 'guest' ? 'You cancelled this order.' : 'The restaurant cancelled this order. Please ask the staff.') : 'The counter could not take this order. Please ask the staff.') : f[2]}</small></span></li>`).join('')}</ol>
      ${o.cancelReq && o.status !== 'CANCELLED' ? `<div class="creq" role="status">${o.cancelReq.status === 'open' ? 'You asked to cancel. The restaurant will reply here.' : o.cancelReq.status === 'declined' ? 'The restaurant could not cancel this order because your food is already being made.' : ''}</div>` : ''}
      <div class="receipt">${o.items.map(l => `<div class="r"><span>${l.qty} × ${esc(l.name)}${l.variant || l.choice ? ` <small style="color:var(--ink2)">(${esc([l.variant, l.choice].filter(Boolean).join(', '))})</small>` : ''}</span><span>${money(l.qty * l.price)}</span></div>`).join('')}
        <div class="r tot"><span>Total</span><span>${money(tot)}</span></div>
        <div class="r"><span>Payment</span><span class="badge ${o.refunded ? 'ref' : o.paid ? 'paid' : 'due'}">${o.refunded ? 'Refunded' : o.paid ? (o.pay === 'online' ? 'Paid online' : 'Paid at counter') : rej ? 'Nothing to pay' : 'Pay at counter'}</span></div></div>
      <div class="toolbar" style="margin-top:16px"><a class="btn" href="#menu">Order more</a><button class="btn ghost" type="button" id="again">Add the same again</button>${['PENDING', 'APPROVED'].includes(o.status) ? `<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel order</button>` : ['PREPARING', 'READY'].includes(o.status) && !(o.cancelReq && ['open', 'declined'].includes(o.cancelReq.status)) ? `<button class="btn ghost" type="button" data-act="askcancel:${o.id}">Ask to cancel</button>` : ''}${!rej && o.status !== 'SERVED' ? '<button class="btn ghost" type="button" id="autoplay">Play (demo)</button>' : ''}</div>
      <div class="asks"><button type="button" class="ask" data-ask="Call staff to the table">${ICON.bell}<span>Call staff</span></button><button type="button" class="ask" data-ask="Bring the bill">${ICON.bill}<span>Ask for the bill</span></button><button type="button" class="ask" data-ask="Bring water">${ICON.drop}<span>Water please</span></button></div>
      <p class="demo-hint">This updates live as the counter and kitchen move your order along. In this demo, press Play to see it run.</p>
    </div></div></section>`;
}
let auto = null;
app.addEventListener('click', e => { const m = e.target.closest('[data-mine]'); if (!m) return; S.last = m.dataset.mine; save(); render(); livePill(); });
after.track = () => {
  $('#again')?.addEventListener('click', e => {
    const o = S.orders.find(x => x.id === S.last); if (!o) return;
    let n = 0;
    o.items.forEach(l => { const it = BY_ID[l.id]; if (!it || isOut(it.id)) return; addToCart(it, l.variant, l.choice, l.qty, l.note); n += l.qty; });
    toast(n ? n + ' items added to your cart' : 'Those dishes are sold out right now');
    if (n) setTimeout(() => { location.hash = 'menu'; setTimeout(cartSheet, 500); }, 400);
  });
  $('#autoplay')?.addEventListener('click', () => {
    clearInterval(auto);
    toast('Playing the kitchen side');
    auto = setInterval(() => {
      const o = S.orders.find(x => x.id === S.last); if (!o) return clearInterval(auto);
      const r = rank(o.status); if (r < 0 || r >= FLOW.length - 1) return clearInterval(auto);
      o.status = FLOW[r + 1][0]; if (o.status === 'SERVED') { if (o.pay === 'cash') o.paid = true; setTimeout(confetti, 300); }
      commit();
    }, 2200);
  });
};

/* ================= staff: shared bits ================= */
function setStatus(id, st, extra = {}) {
  pull();
  const o = S.orders.find(x => x.id === id); if (!o) return;
  o.status = st; Object.assign(o, extra); o['t_' + st] = Date.now();
  commit();
}
function ocard(o, acts, cls = '') {
  return `<article class="ocard ${cls}" data-o="${o.id}"><div class="oh"><b>Table ${o.table.slice(1)}</b><small class="${['PENDING', 'APPROVED', 'PREPARING'].includes(o.status) && Date.now() - o.created > 15 * 60000 ? 'late' : ''}">${o.id} · ${ago(o.created)}</small></div>
    ${view === 'kitchen' && ['APPROVED', 'PREPARING'].includes(o.status) ? (() => { const m = (Date.now() - o.created) / 60000; return `<div class="age ${m > 20 ? 'late' : m > 10 ? 'mid' : ''}" title="${Math.round(m)} minutes since ordered"><i style="--w:${Math.min(100, Math.round(m / 25 * 100))}%"></i></div>`; })() : ''}
    ${o.name ? `<div class="who">${esc(o.name)}${view === 'counter' || view === 'owner' ? ' · ' + esc(o.phone || '') : ''}</div>` : ''}
    <ul>${o.items.map((l, ix) => `<li class="${l.done ? 'done' : ''}" ${view === 'kitchen' && o.status === 'PREPARING' ? `data-tick="${o.id}:${ix}" role="button" tabindex="0" aria-pressed="${!!l.done}"` : ''}><i>${l.qty}×</i><span>${esc(l.name)}${l.variant || l.choice || l.note ? ` <small>${esc([l.variant, l.choice, l.note].filter(Boolean).join(' · '))}</small>` : ''}</span></li>`).join('')}</ul>
    ${o.note ? `<div class="note">${esc(o.note)}</div>` : ''}
    ${o.cancelReq && o.cancelReq.status === 'open' && ALLOW[view] ? `<div class="creq">Guest asked to cancel ${ago(o.cancelReq.at)}<span class="toolbar"><button class="btn sun" type="button" data-act="okcancel:${o.id}">Approve cancel</button><button class="btn ghost" type="button" data-act="nocancel:${o.id}">Decline</button></span></div>` : ''}
    <div class="acts">${acts}</div></article>`;
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [act, id] = b.dataset.act.split(':');
  if (['cancel', 'refund', 'okcancel'].includes(act) && !armed(b)) return;
  const map = {
    approve: () => { setStatus(id, 'APPROVED'); toast(id + ' sent to the kitchen'); chime(); },
    reject: () => { setStatus(id, 'REJECTED'); toast(id + ' rejected'); },
    cancel: () => {
      const f = load(); const o = (f ? f.orders : S.orders).find(x => x.id === id); if (!o) return;
      if (view === 'track' && !['PENDING', 'APPROVED'].includes(o.status)) { toast('The kitchen has started. Send a cancel request instead.'); refresh(); return; }
      if (['SERVED', 'CANCELLED', 'REJECTED'].includes(o.status)) { toast('This order is already closed'); return; }
      setStatus(id, 'CANCELLED', { cancelledBy: view === 'track' ? 'guest' : view });
      toast(id + ' cancelled' + (o.paid && !o.refunded ? '. It was paid, so refund it from the owner panel.' : ''));
    },
    refund: () => { const o = S.orders.find(x => x.id === id); if (!o || !o.paid || o.refunded) return; setStatus(id, o.status, { refunded: true, refundedAt: Date.now() }); toast('Refund recorded for ' + id); },
    edit: () => editOrder(id),
    bill: () => billSheet(id),
    askcancel: () => {
      pull(); const o = S.orders.find(x => x.id === id); if (!o) return;
      if (['PENDING', 'APPROVED'].includes(o.status)) { setStatus(id, 'CANCELLED', { cancelledBy: 'guest' }); toast('Order cancelled'); return; }
      if (!['PREPARING', 'READY'].includes(o.status)) return toast('This order is already closed');
      if (o.cancelReq && o.cancelReq.status === 'open') return toast('Your request is already with the restaurant');
      setStatus(id, o.status, { cancelReq: { status: 'open', at: Date.now() } }); toast('Cancel request sent to the restaurant');
    },
    okcancel: () => { pull(); const o = S.orders.find(x => x.id === id); if (!o) return; setStatus(id, 'CANCELLED', { cancelledBy: view, cancelReq: { ...(o.cancelReq || {}), status: 'approved', by: view, done: Date.now() } }); toast(id + ' cancelled' + (o.paid && !o.refunded ? '. It was paid, so refund it from the owner panel.' : '')); },
    nocancel: () => { pull(); const o = S.orders.find(x => x.id === id); if (!o) return; setStatus(id, o.status, { cancelReq: { ...(o.cancelReq || {}), status: 'declined', by: view, done: Date.now() } }); toast('Cancel request declined for ' + id); },
    cook: () => { setStatus(id, 'PREPARING'); toast(id + ' is cooking'); },
    ready: () => { setStatus(id, 'READY'); toast(id + ' is ready'); chime(); },
    served: () => { setStatus(id, 'SERVED'); toast(id + ' served'); },
    paid: () => { const o = S.orders.find(x => x.id === id); setStatus(id, o.status, { paid: true }); toast('Cash received for ' + id); },
  };
  map[act] && map[act]();
});
function armed(b) {
  if (b.dataset.armed) return true;
  const t = b.textContent; b.dataset.armed = '1'; b.textContent = 'Tap again to confirm'; b.classList.add('arm');
  setTimeout(() => { if (b.isConnected && b.dataset.armed) { delete b.dataset.armed; b.textContent = t; b.classList.remove('arm'); } }, 3500);
  return false;
}
function billSheet(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const tot = o.items.reduce((a, l) => a + l.qty * l.price, 0);
  openSheet(`<div class="bill"><h2 id="sheetTitle">Mitahara · Bill</h2><p class="sub">${o.id} · Table ${o.table.slice(1)} · ${esc(o.name || '')} · ${timeOf(o.created)}</p>
    <div class="receipt">${o.items.map(l => `<div class="r"><span>${l.qty} × ${esc(l.name)}${l.variant ? ' (' + esc(l.variant) + ')' : ''}</span><span>${money(l.qty * l.price)}</span></div>`).join('')}
    <div class="r tot"><span>Total</span><span>${money(tot)}</span></div>
    <div class="r"><span>Payment</span><span class="badge ${o.paid ? 'paid' : 'due'}">${o.paid ? (o.pay === 'online' ? 'Paid online' : 'Paid in cash') : 'Not paid yet'}</span></div></div>
    <p class="credit">Prices as on the restaurant's menu. A demo bill, not a tax invoice.</p></div>
    ${o.paid ? '' : `<div class="sheet-foot"><button class="btn" type="button" id="billPaid">Cash received · ${money(tot)}</button></div>`}`,
  b => b.addEventListener('click', e => { if (e.target.closest('#billPaid')) { sheetDone = () => { setStatus(id, o.status, { paid: true }); toast('Cash received for ' + id); }; closeSheet(); } }));
}
function editOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o || o.status !== 'PENDING') return toast('Only orders waiting at the counter can be edited');
  const lines = o.items.map(l => ({ ...l }));
  const draw = () => `<h2 id="sheetTitle">Edit ${o.id} · Table ${o.table.slice(1)}</h2><p class="sub">${esc(o.name || '')} · change quantities or remove dishes before it goes to the kitchen</p>
    <div class="lines">${lines.map((l, i) => `<div class="line"><span class="nm">${esc(l.name)}<small>${esc([l.variant, l.choice].filter(Boolean).join(' · ') || money(l.price) + ' each')}</small></span><span class="lp">${money(l.qty * l.price)}</span>
      <span class="qty"><button type="button" data-el="${i}" data-d="-1" aria-label="One less ${esc(l.name)}">−</button><b>${l.qty}</b><button type="button" data-el="${i}" data-d="1" aria-label="One more ${esc(l.name)}">+</button></span></div>`).join('') || '<p class="muted">No dishes left. Saving will cancel this order.</p>'}</div>
    <div class="sum"><div class="tot"><span>New total</span><span>${money(lines.reduce((a, l) => a + l.qty * l.price, 0))}</span></div></div>
    <div class="sheet-foot"><button class="btn" type="button" id="eoSave">Save changes</button></div>`;
  openSheet(draw(), b => b.addEventListener('click', e => {
    const d = e.target.closest('[data-el]');
    if (d) { const l = lines[+d.dataset.el]; l.qty = Math.min(20, l.qty + +d.dataset.d); if (l.qty <= 0) lines.splice(+d.dataset.el, 1); b.innerHTML = draw(); return; }
    if (e.target.closest('#eoSave')) {
      if (!lines.length) { sheetDone = () => setStatus(id, 'CANCELLED', { cancelledBy: 'counter' }); toast(id + ' cancelled'); return closeSheet(); }
      sheetDone = () => { setStatus(id, 'PENDING', { items: lines, edited: Date.now() }); toast(id + ' updated'); };
      closeSheet();
    }
  }));
}
let actx;
function chime() {
  try { actx = actx || new AudioContext(); const t = actx.currentTime;
    [660, 880].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .14); g.gain.linearRampToValueAtTime(.12, t + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .14 + .5); o.connect(g).connect(actx.destination); o.start(t + i * .14); o.stop(t + i * .14 + .55); });
  } catch {}
}
const sampleNote = () => S.orders.some(o => o.sample) ? '<p class="credit" style="margin-top:10px">Orders marked with an MT number below 107 are sample orders for this demo.</p>' : '';

/* ================= kitchen ================= */
function vKitchen() {
  const col = (title, list, acts, cls) => `<div class="col"><h2>${title}<span>${list.length}</span></h2>${list.length ? list.map(o => ocard(o, acts(o), cls)).join('') : '<p class="muted">Nothing here right now</p>'}</div>`;
  const by = s => S.orders.filter(o => o.status === s).sort((a, b) => a.created - b.created);
  return `<section class="staff wrap">
    <div class="staff-head"><div><h1>Kitchen</h1><p>New tickets appear here as soon as the counter confirms them. A chime plays when a ticket moves.</p></div>
      <div class="toolbar"><span class="clock" id="kclock">${timeOf(Date.now())}</span><button class="btn ghost" type="button" id="bigText" aria-pressed="${document.body.classList.contains('big')}">Large text</button></div></div>
    <div class="board">
      ${col('New tickets', by('APPROVED'), o => `<button class="btn sun" type="button" data-act="cook:${o.id}">Start cooking</button><button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`, 'new')}
      ${col('Cooking', by('PREPARING'), o => `<button class="btn" type="button" data-act="ready:${o.id}">Mark ready</button><button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`)}
      ${col('Ready to serve', by('READY'), o => `<button class="btn ghost" type="button" data-act="served:${o.id}">Served</button>`, 'ready')}
    </div>${sampleNote()}</section>`;
}

/* ================= counter ================= */
function vCounter() {
  const pend = S.orders.filter(o => o.status === 'PENDING');
  const due = S.orders.filter(o => !o.paid && !['REJECTED', 'CANCELLED'].includes(o.status));
  const amt = o => money(o.items.reduce((a, l) => a + l.qty * l.price, 0));
  const dueSum = due.reduce((a, o) => a + o.items.reduce((b, l) => b + l.qty * l.price, 0), 0);
  return `<section class="staff wrap">
    <div class="strip"><div><small>Waiting to confirm</small><b>${pend.length}</b></div><div><small>Cash still to collect</small><b>${money(dueSum)}</b></div><div><small>Table requests</small><b>${(S.asks || []).length}</b></div><div><small>Cancel requests</small><b>${S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open').length}</b></div></div>
    ${(() => { const rq = S.orders.filter(o => o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED'); return rq.length ? `<div class="col" style="margin-bottom:16px"><h2>Cancel requests<span>${rq.length}</span></h2>${rq.map(o => ocard(o, '')).join('')}</div>` : ''; })()}
    <div class="staff-head"><div><h1>Counter</h1><p>Confirm new orders and take cash. Online orders arrive already paid.</p></div></div>
    ${(S.asks || []).length ? `<div class="asklist">${S.asks.map(a => `<div class="askrow"><span class="pulse-dot"></span><b>Table ${a.table.slice(1)}</b><span>${esc(a.what)} · ${ago(a.at)}</span><button class="btn" type="button" data-done="${a.id}">Done</button></div>`).join('')}</div>` : ''}
    <div class="board" style="grid-template-columns:repeat(2,minmax(280px,1fr))">
      <div class="col"><h2>New orders to confirm<span>${pend.length}</span></h2>${pend.length ? pend.map(o => ocard(o, `<button class="btn sun" type="button" data-act="approve:${o.id}">Send to kitchen</button><button class="btn ghost" type="button" data-act="edit:${o.id}">Edit</button><button class="btn ghost" type="button" data-act="reject:${o.id}">Reject</button>`, 'new')).join('') : '<p class="muted">No new orders</p>'}</div>
      <div class="col"><h2>Cash to collect<span>${due.length}</span></h2>${due.length ? due.map(o => ocard(o, `<span class="badge due" style="align-self:center">${amt(o)} due</span><button class="btn" type="button" data-act="paid:${o.id}">Cash received</button><button class="btn ghost" type="button" data-act="bill:${o.id}">Bill</button>${o.status !== 'SERVED' ? `<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>` : ''}`)).join('') : '<p class="muted">Everyone has paid</p>'}</div>
    </div>${sampleNote()}</section>`;
}

/* ================= stock ================= */
let SQ = '', SF = 'all';
function vStock() {
  const lv = { in: 'In stock', low: 'Low', out: 'Out' };
  const list = ALLCATS.flatMap(c => c.items);
  const n = k => list.filter(it => stockOf(it.id).lv === k).length;
  return `<section class="staff wrap">
    <div class="staff-head"><div><h1>Stock</h1><p>Set each dish to in stock, low or out. Add a count if you want it to go down as guests order. Out-of-stock dishes can't be ordered.</p></div></div>
    <div class="strip"><div><small>In stock</small><b>${n('in')}</b></div><div><small>Low</small><b>${n('low')}</b></div><div><small>Out</small><b>${n('out')}</b></div></div>
    <div class="panel">
      <label class="search" style="margin-bottom:10px">${ICON.search}<span class="sr">Find a dish</span><input id="sq" type="search" placeholder="Find a dish" autocomplete="off" value="${esc(SQ)}"></label>
      <div class="stockbar pills" role="group" aria-label="Show">${[['all', 'All dishes'], ['low', 'Low'], ['out', 'Out']].map(([k, l]) => `<button type="button" data-sf="${k}" aria-pressed="${SF === k}">${l}</button>`).join('')}</div>
      <div id="stockList">${list.map(it => { const sk = stockOf(it.id); return `<div class="stockrow" data-n="${esc(it.name.toLowerCase())}" data-lv="${sk.lv}"><span class="nm">${esc(it.name)}<small>${esc(it.cat)}</small></span><span class="lvl ${sk.lv}">${lv[sk.lv]}${sk.qty != null ? ' · ' + sk.qty : ''}</span>
        <span class="seg" role="group" aria-label="Stock for ${esc(it.name)}">${['in', 'low', 'out'].map(k => `<button type="button" data-st="${it.id}:${k}" data-lv="${k}" class="${sk.lv === k ? 'on' : ''}" aria-pressed="${sk.lv === k}">${lv[k]}</button>`).join('')}</span>
        <label class="cnt">Count<input type="number" inputmode="numeric" min="0" max="999" data-cnt="${it.id}" value="${sk.qty ?? ''}" placeholder="—" aria-label="Count for ${esc(it.name)}"></label></div>`; }).join('')}</div>
    </div></section>`;
}
function filterStock() {
  $$('.stockrow').forEach(r => r.hidden = !(r.dataset.n.includes(SQ) && (SF === 'all' || r.dataset.lv === SF)));
}
after.stock = () => {
  filterStock();
  $('#sq').addEventListener('input', e => { SQ = e.target.value.trim().toLowerCase(); filterStock(); });
};
app.addEventListener('click', e => {
  const f = e.target.closest('[data-sf]');
  if (f) { SF = f.dataset.sf; $$('[data-sf]').forEach(x => x.setAttribute('aria-pressed', x === f)); filterStock(); return; }
  const b = e.target.closest('[data-st]'); if (!b) return;
  const [id, k] = b.dataset.st.split(':');
  const patch = { level: k }; if (k === 'out') patch.qty = (S.stock?.[id]?.qty != null) ? 0 : undefined; if (k === 'in' && S.stock?.[id]?.qty === 0) patch.qty = undefined;
  setStock(id, patch);
  toast((BY_ID[id]?.name || 'Dish') + ': ' + { in: 'in stock', low: 'running low', out: 'out of stock' }[k]);
  const y = scrollY; render(); scrollTo(0, y);
});
app.addEventListener('change', e => {
  const c = e.target.closest('[data-cnt]'); if (!c) return;
  const v = c.value === '' ? undefined : Math.max(0, Math.min(999, Math.round(+c.value)));
  const id = c.dataset.cnt, cur = (S.stock || {})[id] || {};
  setStock(id, { qty: v, level: v === 0 ? 'out' : (cur.level === 'out' && v > 0 ? 'in' : cur.level) });
  toast((BY_ID[id]?.name || 'Dish') + (v === undefined ? ': count removed' : ': ' + v + ' left'));
  const y = scrollY; render(); scrollTo(0, y);
});

/* ================= owner ================= */
let otab = 'today', OF = 'all';
const OFS = [['all', 'All'], ['active', 'In progress'], ['served', 'Served'], ['closed', 'Cancelled'], ['refund', 'Refunds'], ['req', 'Cancel requests']];
const OFN = {
  all: () => true,
  active: o => ['PENDING', 'APPROVED', 'PREPARING', 'READY'].includes(o.status),
  served: o => o.status === 'SERVED',
  closed: o => ['CANCELLED', 'REJECTED'].includes(o.status),
  refund: o => o.refunded || (o.paid && ['CANCELLED', 'REJECTED'].includes(o.status)),
  req: o => o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED',
};
app.addEventListener('click', e => { const f = e.target.closest('[data-of]'); if (!f) return; OF = f.dataset.of; const y = scrollY; render(); scrollTo(0, y); });
function vOwner() {
  const ok = S.orders.filter(o => !['REJECTED', 'CANCELLED'].includes(o.status));
  const refunds = S.orders.filter(o => o.refunded).reduce((a, o) => a + o.items.reduce((b, l) => b + l.qty * l.price, 0), 0);
  const tot = o => o.items.reduce((a, l) => a + l.qty * l.price, 0);
  const sales = ok.reduce((a, o) => a + tot(o), 0);
  const paid = ok.filter(o => o.paid && !o.refunded).reduce((a, o) => a + tot(o), 0);
  const live = S.orders.filter(o => ['PENDING', 'APPROVED', 'PREPARING', 'READY'].includes(o.status)).length;
  const counts = {}; ok.forEach(o => o.items.forEach(l => counts[l.name] = (counts[l.name] || 0) + l.qty));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top[0]?.[1] || 1;
  const label = { PENDING: 'Waiting for counter', APPROVED: 'Sent to kitchen', PREPARING: 'Cooking', READY: 'Ready', SERVED: 'Served', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
  const tabs = ['today', 'menu', 'tables', 'staff'].map(t => `<button type="button" data-ot="${t}" class="${otab === t ? 'on' : ''}">${{ today: 'Today', menu: 'Menu editor', tables: 'Table QR codes', staff: 'Staff' }[t]}</button>`).join('');
  /* kitchen speed: minutes from order placed to served, for orders the demo timed */
  const timed = ok.filter(o => o.status === 'SERVED' && o.t_SERVED && o.t_SERVED > o.created).map(o => (o.t_SERVED - o.created) / 60000);
  const avgServe = timed.length ? Math.round(timed.reduce((a, b) => a + b, 0) / timed.length) : null;
  const onTime = timed.filter(m => m <= 20).length;
  const speedPanel = `<div class="panel speed"><h2>Kitchen speed</h2>${timed.length
    ? `<div class="spd"><div><small>Average time to serve</small><b>${avgServe} min</b></div><div><small>Served within 20 min</small><b>${onTime} of ${timed.length}</b></div></div><div class="spdbar" role="img" aria-label="${onTime} of ${timed.length} orders served within 20 minutes"><i data-w="${Math.round(onTime / timed.length * 100)}"></i></div>`
    : '<p class="muted">Times show here once an order placed today is marked served.</p>'}</div>`;
  let body = '';
  if (otab === 'today') body = `
    <div class="kpis">
      <div class="kpi"><small>Sales today</small><b data-count="${sales}" data-money="1">${money(sales)}</b></div>
      <div class="kpi"><small>Orders</small><b data-count="${ok.length}">${ok.length}</b></div>
      <div class="kpi"><small>Average order</small><b data-count="${Math.round(ok.length ? sales / ok.length : 0)}" data-money="1">${money(ok.length ? sales / ok.length : 0)}</b></div>
      <div class="kpi"><small>Collected so far</small><b data-count="${paid}" data-money="1">${money(paid)}</b></div>
    </div>
    ${(() => { const cash = ok.filter(o => o.pay === 'cash').reduce((a, o) => a + tot(o), 0), onl = sales - cash, pc = sales ? Math.round(cash / sales * 100) : 0; return `<div class="split panel"><div class="split-top"><span><i class="sw1"></i>Cash ${money(cash)}</span><span><i class="sw2"></i>Online ${money(onl)}</span>${refunds ? `<span>Refunded ${money(refunds)}</span>` : ''}</div><div class="split-bar"><i style="--w:${pc}%"></i></div></div>`; })()}
    <div class="panels">
      <div class="panel"><h2>Orders by hour</h2>${hourChart(ok, tot)}</div>
      ${speedPanel}
      <div class="panel"><h2>Most ordered today</h2><div class="bars">${top.map(([n, c]) => `<div class="bar"><span>${esc(n)}</span><b>${c}</b><span class="tr"><i data-w="${Math.round(c / max * 100)}"></i></span></div>`).join('') || '<p class="muted">No orders yet</p>'}</div></div>
      <div class="panel"><h2>All orders · ${live} in progress</h2><div class="pills" role="group" aria-label="Show orders" style="margin:-4px 0 10px">${OFS.map(([k, l]) => `<button type="button" data-of="${k}" aria-pressed="${OF === k}">${l} (${S.orders.filter(OFN[k]).length})</button>`).join('')}</div><div class="olist">${S.orders.filter(OFN[OF]).reverse().map(o => `<div class="orow"><b>${o.id}</b><span>Table ${o.table.slice(1)} · ${esc(o.name || '')} · ${o.items.reduce((a, l) => a + l.qty, 0)} items</span><span>${money(tot(o))}</span><span class="s">${timeOf(o.created)} · ${label[o.status]}${o.phone ? ' · ' + esc(o.phone) : ''}</span><span class="badge ${o.refunded ? 'ref' : o.paid ? 'paid' : ['REJECTED', 'CANCELLED'].includes(o.status) ? '' : 'due'}">${o.refunded ? 'Refunded' : o.paid ? 'Paid' : ['REJECTED', 'CANCELLED'].includes(o.status) ? 'No charge' : 'Due'}</span>${(() => {
      const a = [];
      if (o.status === 'PENDING') a.push(`<button class="btn sun" type="button" data-act="approve:${o.id}">Approve</button>`, `<button class="btn ghost" type="button" data-act="reject:${o.id}">Reject</button>`);
      if (o.cancelReq && o.cancelReq.status === 'open' && o.status !== 'CANCELLED') a.push(`<button class="btn sun" type="button" data-act="okcancel:${o.id}">Approve cancel request</button>`, `<button class="btn ghost" type="button" data-act="nocancel:${o.id}">Decline</button>`);
      else if (['PENDING', 'APPROVED', 'PREPARING', 'READY'].includes(o.status)) a.push(`<button class="btn ghost" type="button" data-act="cancel:${o.id}">Cancel</button>`);
      if (o.paid && !o.refunded && ['SERVED', 'CANCELLED', 'REJECTED'].includes(o.status)) a.push(`<button class="btn ghost" type="button" data-act="refund:${o.id}">Refund ${money(tot(o))}</button>`);
      return a.length ? `<span style="grid-column:1/-1" class="toolbar oacts">${a.join('')}</span>` : '';
    })()}</div>`).join('')}</div></div>
    </div>
    <div class="toolbar" style="margin-top:16px"><button class="btn" type="button" id="copySum">Copy today's summary</button><button class="btn ghost" type="button" id="resetDemo">Reset demo data</button></div>${sampleNote()}`;
  if (otab === 'menu') body = `<div class="panels">
    <form class="panel" id="addCat" novalidate><h2>Add a category</h2>
      <div class="field"><label for="ncName">Category name</label><input id="ncName" maxlength="40" placeholder="Like Chaat or Sizzlers" required></div>
      <div class="field"><label for="ncGroup">Menu section</label><select id="ncGroup">${ALLGROUPS.map(g => `<option>${esc(g)}</option>`).join('')}</select></div>
      <p class="err" id="ncErr"></p><button class="btn" type="submit">Add category</button></form>
    <form class="panel" id="addDish" novalidate><h2>Add a dish</h2>
      <div class="field"><label for="ndCat">Category</label><select id="ndCat">${ALLCATS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="ndName">Dish name</label><input id="ndName" maxlength="60" required></div>
      <div class="guest2"><div class="field"><label for="ndPrice">Price ₹</label><input id="ndPrice" type="number" inputmode="numeric" min="1" max="99999" required></div>
      <div class="field"><label for="ndPrice2">Second size ₹ (optional)</label><input id="ndPrice2" type="number" inputmode="numeric" min="1" max="99999" placeholder="Like full plate"></div></div>
      <p class="err" id="ndErr"></p><button class="btn" type="submit">Add dish</button></form>
  </div>
  <div class="panel" style="margin-top:16px"><h2>All dishes</h2><p class="credit" style="margin:-6px 0 10px">Switch a dish off when it runs out, or edit its name and price. Guests see changes straight away.</p>
    <label class="search" style="margin-bottom:10px">${ICON.search}<span class="sr">Find a dish</span><input id="aq" type="search" placeholder="Find a dish" autocomplete="off"></label>
    <div class="avail">${ALLCATS.map(c => `<div class="mcat"><div class="mhead"><b>${esc(c.name)}</b><small>${esc(c.group)} · ${c.items.length} dishes</small><button type="button" class="mini" data-me="rencat:${c.id}">Rename</button>${c.custom ? `<button type="button" class="mini" data-me="delcat:${c.id}">Delete</button>` : ''}</div>
      ${c.items.map(it => `<div class="mrow" data-n="${esc(it.name.toLowerCase())}"><span>${esc(it.name)} <small style="color:var(--ink2)">· ${it.variants ? it.variants.map(v => money(v.price)).join(' / ') : money(it.price)}</small></span><button type="button" class="mini" data-me="edit:${it.id}">Edit</button><span class="sw"><input type="checkbox" data-av="${it.id}" ${isOut(it.id) ? '' : 'checked'} aria-label="${esc(it.name)} available"><span></span></span></div>`).join('') || '<p class="muted" style="padding:8px">No dishes yet. Add one above.</p>'}</div>`).join('')}</div></div>`;
  if (otab === 'tables') body = `<div class="panel"><h2>Print one QR code per table</h2><p class="credit" style="margin:-6px 0 12px">Each code opens the menu with that table already chosen. On the live site these point to the restaurant's own web address.</p>
    <div class="qrs">${TABLES.map(t => `<div class="qr"><div class="qrc" data-q="${t.n}"></div><b>Table ${t.n}</b><small>${esc(t.area)}</small></div>`).join('')}</div></div>`;
  if (otab === 'staff') body = `<div class="panel"><h2>Who can open which screen</h2><p class="credit" style="margin:-6px 0 12px">Each person signs in with their own login. On the live site the owner adds and removes staff here, and the server checks every sign-in.</p>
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
  requestAnimationFrame(() => setTimeout(() => $$('.bar .tr i, .spdbar i').forEach(i => i.style.width = i.dataset.w + '%'), 60));
  $$('[data-ot]').forEach(b => b.addEventListener('click', () => { otab = b.dataset.ot; render(); }));
  $('#copySum')?.addEventListener('click', async () => {
    const ok = S.orders.filter(o => !['REJECTED', 'CANCELLED'].includes(o.status)), t = o => o.items.reduce((a, l) => a + l.qty * l.price, 0);
    const sales = ok.reduce((a, o) => a + t(o), 0), cash = ok.filter(o => o.pay === 'cash').reduce((a, o) => a + t(o), 0);
    const cnt = {}; ok.forEach(o => o.items.forEach(l => cnt[l.name] = (cnt[l.name] || 0) + l.qty));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `- ${n}: ${c}`).join('\n');
    const txt = `Mitahara · today\nOrders: ${ok.length}\nSales: ${money(sales)} (cash ${money(cash)}, online ${money(sales - cash)})\nCancelled or rejected: ${S.orders.length - ok.length}\nMost ordered:\n${top}`;
    try { await navigator.clipboard.writeText(txt); toast('Summary copied'); } catch { openSheet(`<h2 id="sheetTitle">Today's summary</h2><p class="sub">Copying isn't allowed here, so select and copy it yourself.</p><pre class="sumtxt">${esc(txt)}</pre>`); }
  });
  $('#resetDemo')?.addEventListener('click', e => { if (!armed(e.currentTarget)) return; S = seed(); buildMenu({}); menuSig = '{}'; commit(); toast('Demo data reset'); });
  $('#aq')?.addEventListener('input', e => { const q = e.target.value.toLowerCase(); $$('.avail .mrow').forEach(l => l.hidden = !l.dataset.n.includes(q)); $$('.avail .mcat').forEach(c => c.hidden = !!q && !$$('.mrow', c).some(r => !r.hidden)); });
  $$('[data-av]').forEach(c => c.addEventListener('change', () => { pull(); setStock(c.dataset.av, c.checked ? { level: 'in', qty: (S.stock?.[c.dataset.av]?.qty === 0 ? undefined : S.stock?.[c.dataset.av]?.qty) } : { level: 'out' }); toast(BY_ID[c.dataset.av].name + (c.checked ? ' is back on' : ' marked sold out')); }));
  if ($('.qrc')) loadQR().then(() => $$('.qrc').forEach(el => { el.innerHTML = ''; const base = location.href.split('#')[0]; new window.QRCode(el, { text: base + '#table-' + el.dataset.q, width: 220, height: 220, colorDark: '#1f3b2a', colorLight: '#ffffff' }); })).catch(() => $$('.qrc').forEach(el => el.innerHTML = '<p class="muted">QR codes could not load</p>'));
};
let qrP;
function loadQR() { return qrP = qrP || new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); }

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
  const by = {};
  list.forEach(o => { const h = new Date(o.created).getHours(); by[h] = (by[h] || 0) + tot(o); });
  const hrs = Object.keys(by).map(Number); if (!hrs.length) return '<p class="muted">No orders yet</p>';
  const lo = Math.min(...hrs), hi = Math.max(...hrs), max = Math.max(...Object.values(by));
  const cols = []; for (let h = lo; h <= hi; h++) cols.push(h);
  return `<div class="hours">${cols.map(h => `<div class="hcol" title="${money(by[h] || 0)}"><span class="hv">${by[h] ? money(by[h]) : ''}</span><i style="--h:${Math.round((by[h] || 0) / max * 100)}%"></i><small>${(h % 12 || 12) + (h < 12 ? ' am' : ' pm')}</small></div>`).join('')}</div>`;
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
  const [id, ix] = el.dataset.tick.split(':');
  pull();
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const l = o.items[+ix]; l.done = !l.done;
  if (o.items.every(x => x.done)) toast('All dishes ready for table ' + o.table.slice(1) + '. Tap Mark ready.');
  save(); bc?.postMessage('sync'); refresh();
}
app.addEventListener('click', e => { const t = e.target.closest('[data-tick]'); if (t) tick(t); });
app.addEventListener('keydown', e => { const t = e.target.closest('[data-tick]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tick(t); } });

/* ================= owner: menu editor ================= */
function editMenu(fn, msg) {
  pull();
  S.edits = S.edits || {};
  fn(S.edits);
  buildMenu(S.edits); menuSig = JSON.stringify(S.edits);
  commit(); msg && toast(msg);
}
const uid = p => p + '-' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
document.addEventListener('submit', e => {
  if (e.target.id === 'addCat') {
    e.preventDefault();
    const name = $('#ncName').value.trim(), group = $('#ncGroup').value;
    if (name.length < 2) { $('#ncErr').textContent = 'Please type a category name'; $('#ncName').focus(); return; }
    if (ALLCATS.some(c => c.name.toLowerCase() === name.toLowerCase())) { $('#ncErr').textContent = 'There is already a category with that name'; return; }
    editMenu(E => (E.cats = E.cats || []).push({ id: uid('cat'), name, group }), name + ' added. Add dishes to it below.');
  }
  if (e.target.id === 'addDish') {
    e.preventDefault();
    const catId = $('#ndCat').value, name = $('#ndName').value.trim(), p1 = Math.round(+$('#ndPrice').value), p2 = Math.round(+$('#ndPrice2').value);
    if (name.length < 2) { $('#ndErr').textContent = 'Please type the dish name'; $('#ndName').focus(); return; }
    if (!(p1 > 0)) { $('#ndErr').textContent = 'Please type a price above 0'; $('#ndPrice').focus(); return; }
    if ($('#ndPrice2').value && !(p2 > 0)) { $('#ndErr').textContent = 'The second price has to be above 0'; return; }
    const it = { id: uid('dish'), catId, name, price: p1 };
    if (p2 > 0) it.variants = [{ label: 'Half', price: p1 }, { label: 'Full', price: p2 }];
    editMenu(E => (E.items = E.items || []).push(it), name + ' added to the menu');
  }
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-me]'); if (!b) return;
  const [act, id] = b.dataset.me.split(':');
  if (act === 'edit') {
    const it = BY_ID[id]; if (!it) return;
    openSheet(`<h2 id="sheetTitle">Edit dish</h2><p class="sub">${esc(it.cat)}</p>
      <div class="field"><label for="edName">Dish name</label><input id="edName" maxlength="60" value="${esc(it.name)}"></div>
      ${it.variants ? it.variants.map((v, k) => `<div class="field"><label for="edP${k}">${esc(v.label)} price ₹</label><input id="edP${k}" type="number" inputmode="numeric" min="1" value="${v.price}"></div>`).join('') : `<div class="field"><label for="edP">Price ₹</label><input id="edP" type="number" inputmode="numeric" min="1" value="${it.price}"></div>`}
      <p class="err" id="edErr"></p>
      <div class="sheet-foot"><button class="btn ghost" type="button" id="edDel">Delete dish</button><button class="btn" type="button" id="edSave">Save</button></div>`,
    sb => sb.addEventListener('click', ev => {
      if (ev.target.closest('#edDel')) { if (!armed(ev.target.closest('#edDel'))) return; sheetDone = () => editMenu(E => { if ((E.items || []).some(x => x.id === id)) E.items = E.items.filter(x => x.id !== id); else (E.rm = E.rm || {})[id] = 1; }, it.name + ' deleted'); return closeSheet(); }
      if (!ev.target.closest('#edSave')) return;
      const name = $('#edName').value.trim();
      if (name.length < 2) { $('#edErr').textContent = 'Please type the dish name'; return; }
      let change;
      if (it.variants) { const vs = it.variants.map((v, k) => ({ label: v.label, price: Math.round(+$('#edP' + k).value) })); if (vs.some(v => !(v.price > 0))) { $('#edErr').textContent = 'Every price has to be above 0'; return; } change = { name, variants: vs }; }
      else { const pr = Math.round(+$('#edP').value); if (!(pr > 0)) { $('#edErr').textContent = 'Please type a price above 0'; return; } change = { name, price: pr }; }
      sheetDone = () => editMenu(E => {
        const own = (E.items || []).find(x => x.id === id);
        if (own) Object.assign(own, change); else (E.ch = E.ch || {})[id] = change;
      }, name + ' saved');
      closeSheet();
    }));
  }
  if (act === 'rencat') {
    const c = ALLCATS.find(x => x.id === id); if (!c) return;
    openSheet(`<h2 id="sheetTitle">Rename category</h2><div class="field"><label for="rcName">Category name</label><input id="rcName" maxlength="40" value="${esc(c.name)}"></div><p class="err" id="rcErr"></p>
      <div class="sheet-foot"><button class="btn" type="button" id="rcSave">Save</button></div>`,
    sb => sb.addEventListener('click', ev => {
      if (!ev.target.closest('#rcSave')) return;
      const name = $('#rcName').value.trim(); if (name.length < 2) { $('#rcErr').textContent = 'Please type a name'; return; }
      sheetDone = () => editMenu(E => { const own = (E.cats || []).find(x => x.id === id); if (own) own.name = name; else (E.cn = E.cn || {})[id] = name; }, 'Renamed to ' + name);
      closeSheet();
    }));
  }
  if (act === 'delcat') {
    if (!armed(b)) return;
    const c = ALLCATS.find(x => x.id === id);
    editMenu(E => { E.cats = (E.cats || []).filter(x => x.id !== id); E.items = (E.items || []).filter(x => x.catId !== id); }, (c ? c.name : 'Category') + ' deleted');
  }
});

/* ================= table requests ================= */
app.addEventListener('click', e => {
  const a = e.target.closest('[data-ask]');
  if (a) {
    pull();
    S.asks = S.asks || [];
    const o = S.orders.find(x => x.id === S.last);
    const table = (o && o.table) || S.table; if (!table) return tableSheet();
    S.asks.push({ id: Date.now(), table, what: a.dataset.ask, at: Date.now() });
    a.classList.add('sent'); setTimeout(() => a.classList.remove('sent'), 1200);
    save(); bc?.postMessage('sync'); toast('The counter has your request');
    return;
  }
  const dn = e.target.closest('[data-done]');
  if (dn) { pull(); S.asks = (S.asks || []).filter(x => String(x.id) !== dn.dataset.done); commit(); toast('Request cleared'); }
});

/* ================= swipe sheet down to close ================= */
{
  let y0 = null, dy = 0;
  const panel = $('.sheet-panel');
  panel.addEventListener('touchstart', e => { if (panel.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; panel.style.transition = 'none'; }, { passive: true });
  panel.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) panel.style.transform = `translateY(${dy}px)`; }, { passive: true });
  panel.addEventListener('touchend', () => {
    if (y0 === null) return; y0 = null; panel.style.transition = 'transform .35s cubic-bezier(.22,1,.36,1)';
    if (dy > 110) { panel.style.transform = 'translateY(100%)'; setTimeout(() => { panel.style.transform = ''; panel.style.transition = ''; closeSheet(); }, 200); }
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
const ready = () => document.body.classList.add('ready');
const minShow = () => reduced ? 0 : Math.max(0, 900 - performance.now());
document.fonts ? document.fonts.ready.then(() => setTimeout(ready, minShow())) : setTimeout(ready, minShow());
setTimeout(ready, 3000);
}

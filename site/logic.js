/* The rules of the restaurant: who may do what, prices, stock and order steps.
   The server uses this file to decide; the page uses the same file when it runs without a server. */
(root => {
const make = (MENU_SRC, NOTES, TABLE_SRC) => {
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const TABLES = TABLE_SRC.map(([id, area]) => ({ id, n: +id.slice(1), area }));
  const CLOSED = ['REJECTED', 'CANCELLED'], ACTIVE = ['APPROVED', 'PREPARING', 'READY'], STATUS = [...ACTIVE, 'SERVED', ...CLOSED];
  const BILL = 'Bring the bill', WHAT = ['Call staff to the table', 'Bring a water bottle', 'Clean the table', 'Bring plates and spoons', 'Bring tissues', 'Pack the leftovers', BILL];
  const MAXP = 99999;
  /* a tablet with a wrong clock still shows the right times: skew is the difference to the server's clock */
  let skew = 0; const now = () => Date.now() + skew, setSkew = ms => { skew = ms; };

  /* ---------- money and time ---------- */
  const orderTotal = o => o.items.reduce((a, l) => a + l.qty * l.price, 0);
  /* money still to take, or to give back, when an order was edited after it was paid */
  const dueOf = o => CLOSED.includes(o.status) || o.refunded ? 0 : o.paid ? Math.max(0, orderTotal(o) - (o.paidAmt ?? orderTotal(o))) : orderTotal(o);
  const backOf = o => o.paid && !o.refunded && !CLOSED.includes(o.status) ? Math.max(0, (o.paidAmt ?? 0) - orderTotal(o)) : 0;
  /* what the guest really paid, which is what a refund gives back */
  const tookOf = o => o.paid ? o.paidAmt ?? orderTotal(o) : 0;
  const owesRefund = o => o.paid && !o.refunded && CLOSED.includes(o.status);
  /* the restaurant's day runs from 4 am in India, so a late dinner still counts as today */
  const IST = 19800000, DAY = 86400000, FOUR = 4 * 3600000;
  const dayStart = () => Math.floor((now() + IST - FOUR) / DAY) * DAY + FOUR - IST;
  const isToday = o => o.sample || o.created >= dayStart();
  const serveTimes = list => list.filter(o => o.status === 'SERVED' && o.t_SERVED && o.t_SERVED > o.created).map(o => (o.t_SERVED - o.created) / 60000);
  /* a table's open orders: still being made, or not fully paid */
  const tableOrders = (s, t) => s.orders.filter(o => o.table === t && (ACTIVE.includes(o.status) || dueOf(o) > 0));

  /* ---------- menu ---------- */
  const BASE = MENU_SRC.map(c => ({
    ...c,
    items: c.items.split(';').map(t => {
      let [name, price, labels, choices] = t.split('|');
      let tag = '';
      if (name.includes('#')) [name, tag] = name.split('#');
      const prices = price.split('/').map(Number);
      const item = { id: c.id + '-' + slug(name), name, cat: c.name, catId: c.id, group: c.group, price: prices[0], tag, note: NOTES[name] || '' };
      if (prices.length > 1) item.variants = labels.split('/').map((l, k) => ({ label: l, price: prices[k] }));
      if (choices) item.choices = choices.split('/');
      return item;
    }),
  }));
  const ALLGROUPS = [...new Set(BASE.map(c => c.group))];
  function menuOf(E = {}) {
    const rm = E.rm || {}, ch = E.ch || {}, cn = E.cn || {}, rmCat = E.rmCat || {}, cg = E.cg || {};
    const cats = BASE.map(c => ({ ...c, items: c.items.slice() }))
      .concat((E.cats || []).map(c => ({ id: c.id, name: c.name, group: c.group, items: [], custom: true })));
    cats.forEach(c => { if (cn[c.id]) c.name = cn[c.id]; if (cg[c.id]) c.group = cg[c.id]; });
    (E.items || []).forEach(it => { const c = cats.find(x => x.id === it.catId); if (c) c.items.push({ tag: '', note: '', ...it, custom: true }); });
    /* dishes the owner moved to another category; if that category is deleted they go with it */
    const moved = [];
    cats.forEach(c => { c.items = c.items.filter(i => { const to = ch[i.id] && ch[i.id].catId; if (!to || to === c.id) return true; moved.push([to, i]); return false; }); });
    moved.forEach(([to, i]) => { const c = cats.find(x => x.id === to); if (c) c.items.push(i); });
    cats.forEach(c => {
      c.items = c.items.filter(i => !rm[i.id]).map(i => {
        const o = { ...i, cat: c.name, catId: c.id, group: c.group }, x = ch[i.id];
        if (x) { if (x.name) o.name = x.name; if (x.variants) { o.variants = x.variants; o.price = x.variants[0].price; } else if (x.price != null) o.price = x.price; }
        return o;
      });
    });
    const ALLCATS = cats.filter(c => !rmCat[c.id]), MENU = ALLCATS.filter(c => c.items.length), ITEMS = MENU.flatMap(c => c.items);
    return { ALLCATS, MENU, ITEMS, BY_ID: Object.fromEntries(ITEMS.map(i => [i.id, i])), GROUPS: [...new Set(MENU.map(c => c.group))] };
  }
  let mSig = null, mNow = null;
  const menuFor = s => { const sig = JSON.stringify(s.edits || {}); if (sig !== mSig) { mSig = sig; mNow = menuOf(s.edits || {}); } return mNow; };

  /* ---------- stock ---------- */
  // level: in, low or out; qty: optional count that counts down as guests order
  function stockOf(s, id) {
    const st = (s.stock || {})[id] || {};
    if ((s.out || {})[id] || st.level === 'out') return { lv: 'out', qty: st.qty ?? null };
    if (st.qty != null) return { lv: st.qty <= 0 ? 'out' : st.qty <= 5 || st.level === 'low' ? 'low' : 'in', qty: st.qty };
    return { lv: st.level === 'low' ? 'low' : 'in', qty: null };
  }
  /* counts go down when guests order, and back up when an order is cancelled before cooking */
  /* each line remembers how many came off the count (took), so only those go back */
  function useStock(s, items, sign) { s.stock = s.stock || {}; items.forEach(l => {
    const st = s.stock[l.id], has = st && st.qty != null;
    if (sign > 0) { delete l.took; if (has) { l.took = Math.min(st.qty, l.qty); st.qty -= l.took; } }
    else { if (has) st.qty += l.took || 0; delete l.took; }
  }); }
  /* an edited order changes the count only by the difference */
  const sumOf = (a, id, k) => a.filter(l => l.id === id).reduce((n, l) => n + (l[k] || 0), 0);
  function restock(s, old, lines) {
    new Set([...old, ...lines].map(l => l.id)).forEach(id => {
      const st = (s.stock || {})[id], d = sumOf(lines, id, 'qty') - sumOf(old, id, 'qty'); let took = sumOf(old, id, 'took');
      const move = d > 0 ? (st && st.qty != null ? Math.min(st.qty, d) : 0) : -Math.min(took, -d);
      if (st && st.qty != null) st.qty -= move;
      took += move; lines.filter(l => l.id === id).forEach((l, i) => { delete l.took; if (!i && took) l.took = took; });
    });
  }

  /* ---------- the shared data ---------- */
  function seed() {
    const t0 = now(), m = 60000, all = menuOf().ITEMS;
    const mk = (id, t, mins, status, pay, paid, items, note = '') => ({
      id, table: t, area: TABLES.find(x => x.id === t).area, created: t0 - mins * m, status, pay, paid, note, sample: true,
      ...(status === 'SERVED' ? { t_SERVED: t0 - mins * m + (14 + (mins % 13)) * m } : {}),
      items: items.map(([nm, q, v]) => { const it = all.find(x => x.name === nm); const vv = v && it.variants ? it.variants.find(x => x.label === v) : null; return { id: it.id, name: it.name, qty: q, variant: vv ? vv.label : '', choice: it.choices ? it.choices[0] : '', price: vv ? vv.price : it.price, note: '' }; }),
    });
    const st = {
      seq: 106, out: {}, asks: [{ id: 1, table: 'T4', what: 'Bring a water bottle', at: t0 - 2 * m, sample: true }],
      orders: [
        mk('MT-101', 'T7', 96, 'SERVED', 'cash', true, [['Dahi ke Sholay', 1], ['Paneer Tikka', 1], ['Butter Naan', 4], ['Dal Makhani', 1]]),
        mk('MT-102', 'T2', 71, 'SERVED', 'qr', true, [['Veg Hyderabadi Biryani', 2], ['Boondi Raita', 2], ['Virgin Mojito', 2]]),
        mk('MT-103', 'T10', 42, 'SERVED', 'cash', true, [['Corn Crispy / Chilly', 1], ['Hakka Noodles', 1], ['Veg Manchow Soup', 2], ['Oreo Shake', 2, 'Thick']]),
        mk('MT-104', 'T4', 18, 'READY', 'cash', false, [['Paneer Butter Masala', 1], ['Garlic Naan', 3], ['Jeera Rice', 1, 'Full']]),
        mk('MT-105', 'T8', 9, 'PREPARING', 'qr', true, [['Paneer Lawabdar', 1], ['Lachha Paratha', 2], ['Fresh Lime', 2, 'Soda']], 'Less spicy please'),
        mk('MT-106', 'T11', 3, 'APPROVED', 'cash', false, [['Sizzling Brownie with Ice-cream', 1], ['Kiwi Delight', 2]]),
      ],
    };
    st.orders.forEach((o, i) => { o.name = ['Rohit', 'Priya', 'Anil', 'Sneha', 'Vikas', 'Kavya'][i]; o.phone = '98765 4321' + i; });
    return st;
  }
  /* saved data can be cut short or damaged; keep what is usable */
  function clean(f) {
    if (!f || !Array.isArray(f.orders)) return null;
    f.orders = f.orders.filter(o => o && o.id && o.status && TABLES.some(t => t.id === o.table) && Array.isArray(o.items) && o.items.length);
    /* orders used to wait for the counter first; any still waiting go to the kitchen too */
    f.orders.forEach(o => { if (o.status === 'PENDING') o.status = 'APPROVED'; });
    if (!Number.isFinite(f.seq)) f.seq = Math.max(106, ...f.orders.map(o => +String(o.id).slice(3) || 0));
    if (!Array.isArray(f.asks)) f.asks = [];
    return f;
  }
  /* sample orders move up to now when the demo is opened again later, so the screens never look days old */
  function freshen(s) {
    const sm = s.orders.filter(o => o.sample); if (!sm.length) return false;
    const by = now() - 3 * 60000 - Math.max(...sm.map(o => o.created)); if (by <= 6 * 3600000) return false;
    sm.forEach(o => { for (const k in o) if (k === 'created' || k.startsWith('t_')) o[k] += by; });
    (s.asks || []).forEach(x => { if (x.sample) x.at += by; }); return true;
  }
  /* guests' names and numbers are not kept for longer than the owner's figures need them */
  function prune(s) { const n = s.orders.length, a = (s.asks || []).length, old = now() - 3 * DAY; s.orders = s.orders.filter(o => o.sample || o.created > old); s.asks = (s.asks || []).filter(x => x.sample || x.at > old); return n !== s.orders.length || a !== s.asks.length; }

  /* ---------- what each person sees ---------- */
  function viewOf(s, who) {
    const mine = who.gid ? s.orders.filter(o => o.gid === who.gid) : [], v = { edits: s.edits || {}, stock: s.stock || {}, out: s.out || {}, resetAt: s.resetAt, mine: mine.map(o => o.id) };
    const hide = o => { const { gid, cid, ...r } = o; if (gid === who.gid && cid) r.cid = cid; if (who.role === 'KITCHEN' && gid !== who.gid) delete r.phone; return r; };
    if (who.role !== 'GUEST') return { ...v, seq: s.seq, orders: s.orders.map(hide), asks: s.asks };
    const tables = new Set(mine.map(o => o.table));
    return { ...v, orders: mine.map(hide), asks: s.asks.filter(a => tables.has(a.table)), times: serveTimes(s.orders.filter(isToday)) };
  }

  /* ---------- what each person may do ---------- */
  const CAN = {
    step: ['KITCHEN'], back: ['KITCHEN'], tick: ['KITCHEN'],
    reject: ['COUNTER'], edit: ['COUNTER'], pay: ['COUNTER'], payTable: ['COUNTER'], refund: ['COUNTER'], giveback: ['COUNTER'], done: ['COUNTER'],
    okcancel: ['KITCHEN', 'COUNTER'], nocancel: ['KITCHEN', 'COUNTER'], cancel: ['KITCHEN', 'COUNTER'], stock: ['KITCHEN', 'COUNTER'],
    addCat: [], addDish: [], editDish: [], delDish: [], editCat: [], delCat: [], menuBack: [], reset: [],
  };
  const NEXT = { PREPARING: 'APPROVED', READY: 'PREPARING', SERVED: 'READY' };
  const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const no = (error, code) => ({ error, ...(code ? { code } : {}) });
  /* names from a request are looked up only among an object's own keys */
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  const billDone = (s, t) => { if (!tableOrders(s, t).some(o => dueOf(o) > 0)) s.asks = (s.asks || []).filter(a => a.table !== t || a.what !== BILL); };
  function setStatus(s, o, st) {
    if (CLOSED.includes(st) && o.status === 'APPROVED') useStock(s, o.items, -1);
    o.status = st; o['t_' + st] = now();
    /* a finished order can't be cancelled any more, so an open request ends with it */
    if (!ACTIVE.includes(st) && o.cancelReq && o.cancelReq.status === 'open') o.cancelReq = { ...o.cancelReq, status: 'closed', was: 'open' };
    if (CLOSED.includes(st)) billDone(s, o.table);
  }
  const RATE = p => Number.isInteger(p) && p > 0 && p <= MAXP;

  /* who: { role, gid }. free: the page running on its own, where one browser plays every part.
     Everything is checked before anything is changed. */
  function act(s, a, who) {
    if (!a || typeof a !== 'object' || typeof a.t !== 'string') return no('That did not work. Please try again.');
    const t = a.t, staff = who.role !== 'GUEST', need = own(CAN, t), M = menuFor(s);
    const asGuest = t === 'cancel' && (!staff || a.guest);
    if (need && !asGuest && !who.free && who.role !== 'OWNER' && !need.includes(who.role)) return no('Your login can\'t do that', 'denied');
    const o = a.id !== undefined ? s.orders.find(x => x.id === a.id) : null, mineOnly = who.free || (o && o.gid && o.gid === who.gid);
    const moved = () => no((o ? o.id : 'This order') + ' was already changed on another screen', 'moved'), gone = () => no('This order is no longer here', 'gone');
    switch (t) {
      /* ----- guest ----- */
      case 'place': {
        const tb = TABLES.find(x => x.id === a.table), name = str(a.name, 40), ph = str(a.phone, 20).replace(/\D/g, '').slice(-10), cid = str(a.cid, 40);
        if (!tb) return no('Please choose your table'); if (name.length < 2) return no('Please add your name'); if (!/^[6-9]\d{9}$/.test(ph)) return no('Please add a 10-digit mobile number');
        if (!Array.isArray(a.items) || !a.items.length || a.items.length > 60) return no('Your cart is empty');
        const items = [];
        for (const l of a.items) {
          const it = l && own(M.BY_ID, l.id); if (!it) return no((l && str(l.name, 60) || 'A dish') + ' is no longer on the menu', 'menu');
          const v = it.variants ? it.variants.find(x => x.label === l.variant) : null; if (it.variants && !v) return no('The sizes of ' + it.name + ' have changed. Please choose again.', 'menu');
          if (it.choices ? !it.choices.includes(l.choice) : l.choice) return no('Please choose ' + it.name + ' again', 'menu');
          if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 20) return no('20 of one dish is the most per order. Ask the staff for more.');
          const price = v ? v.price : it.price; if (l.price !== price) return no('A price changed. Please check your total.', 'price');
          items.push({ id: it.id, name: it.name, qty: l.qty, variant: v ? v.label : '', choice: it.choices ? l.choice : '', price, note: str(l.note, 80) });
        }
        /* the same cart sent twice (a second tab, a retry after a bad connection) is one order */
        const same = cid && s.orders.find(x => x.cid === cid && x.gid === who.gid && x.table === tb.id && x.items.map(i => i.id + i.variant + i.choice + i.qty).join() === items.map(i => i.id + i.variant + i.choice + i.qty).join());
        if (same && !who.free) return { ok: true, id: same.id };
        const short = [...new Set(items.filter(l => { const k = stockOf(s, l.id); return k.lv === 'out' || (k.qty != null && sumOf(items, l.id, 'qty') > k.qty); }).map(l => l.name))];
        if (short.length) return no(short.join(', ') + (short.length > 1 ? ' are' : ' is') + ' no longer available in that amount. Please change your order.', 'stock');
        if (!who.free) { if (s.orders.filter(x => x.gid === who.gid && ACTIVE.includes(x.status)).length >= 15) return no('You already have many open orders. Please ask the staff.'); if (s.orders.length >= 1500) return no('The kitchen is full right now. Please ask the staff.'); }
        const id = 'MT-' + (++s.seq), n = { id, table: tb.id, area: tb.area, created: now(), status: 'APPROVED', pay: '', paid: false, note: str(a.note, 160), name, phone: ph.slice(0, 5) + ' ' + ph.slice(5), items };
        if (cid) n.cid = cid; if (who.gid) n.gid = who.gid;
        s.orders.push(n); useStock(s, n.items, 1); return { ok: true, id };
      }
      case 'askcancel':
        if (!o || !mineOnly) return gone();
        if (o.status === 'APPROVED') { setStatus(s, o, 'CANCELLED'); o.cancelledBy = 'guest'; return { ok: true, cancelled: true }; }
        if (!['PREPARING', 'READY'].includes(o.status)) return no('This order is already closed');
        if (o.cancelReq && o.cancelReq.status === 'open') return no('Your request is already with the restaurant');
        if (o.cancelReq && o.cancelReq.status === 'declined') return no('The restaurant could not cancel your order');
        o.cancelReq = { status: 'open', at: now() }; return { ok: true };
      case 'rate':
        if (!o || !mineOnly) return gone(); if (o.status !== 'SERVED') return moved(); if (![1, 2, 3, 4, 5].includes(a.rating)) return no('Please pick 1 to 5 stars');
        o.rating = a.rating; return { ok: true };
      case 'say': { const said = str(a.said, 140); if (!o || !mineOnly) return gone(); if (o.status !== 'SERVED' || !o.rating) return moved(); if (!said) return no('Please write something first'); o.said = said; return { ok: true }; }
      case 'ask': case 'unask': {
        if (!TABLES.some(x => x.id === a.table)) return no('Please choose your table');
        if (!who.free && !s.orders.some(x => x.gid === who.gid && x.table === a.table)) return no('Please order first, or call the staff');
        s.asks = s.asks || [];
        if (t === 'unask') { s.asks = s.asks.filter(x => x.table !== a.table || x.what !== BILL); return { ok: true }; }
        if (!WHAT.includes(a.what)) return no('That did not work. Please try again.');
        if (s.asks.some(x => x.table === a.table && x.what === a.what)) return no('The counter already has this request');
        let id = now(); while (s.asks.some(x => x.id === id)) id++;
        s.asks.push({ id, table: a.table, what: a.what, at: now() }); return { ok: true };
      }
      /* ----- cancel: the guest until cooking starts, staff until it is served ----- */
      case 'cancel':
        if (!o || (asGuest && !mineOnly)) return gone();
        if (!ACTIVE.includes(o.status)) return no('This order is already closed');
        if (asGuest && o.status !== 'APPROVED') return no('The kitchen has started. Send a cancel request instead.');
        setStatus(s, o, 'CANCELLED'); o.cancelledBy = asGuest ? 'guest' : str(a.view, 10) || who.role.toLowerCase(); return { ok: true, paid: !!o.paid && !o.refunded };
      case 'okcancel': case 'nocancel':
        if (!o) return gone(); if (!ACTIVE.includes(o.status) || !o.cancelReq || o.cancelReq.status !== 'open') return moved();
        if (t === 'nocancel') { o.cancelReq = { ...o.cancelReq, status: 'declined', done: now() }; return { ok: true }; }
        o.cancelReq = { ...o.cancelReq, status: 'approved', done: now() }; setStatus(s, o, 'CANCELLED'); o.cancelledBy = str(a.view, 10) || 'staff'; return { ok: true, paid: !!o.paid && !o.refunded };
      /* ----- kitchen: one step forward, or back after a wrong tap ----- */
      case 'step': { if (!o) return gone(); const from = own(NEXT, a.to); if (!from || o.status !== from) return moved(); setStatus(s, o, a.to); return { ok: true }; }
      case 'back': {
        if (!o) return gone(); const from = own(NEXT, a.from); if (!from || o.status !== a.from) return moved();
        delete o['t_' + a.from]; o.status = from;
        if (o.cancelReq && o.cancelReq.status === 'closed' && o.cancelReq.was === 'open') { const { was, ...r } = o.cancelReq; o.cancelReq = { ...r, status: 'open' }; }
        return { ok: true };
      }
      case 'tick': { if (!o) return gone(); const l = Number.isInteger(a.ix) && o.items[a.ix]; if (o.status !== 'PREPARING' || !l) return moved(); l.done = !!a.done; return { ok: true, all: o.items.every(x => x.done) }; }
      /* ----- counter ----- */
      case 'reject': { if (!o) return gone(); if (o.status !== 'APPROVED') return moved(); const reason = str(a.reason, 80); setStatus(s, o, 'REJECTED'); if (reason) o.reason = reason; return { ok: true, paid: !!o.paid }; }
      case 'edit': {
        if (!o) return gone(); if (o.status !== 'APPROVED' || (o.edited || 0) !== (a.was || 0) || !Array.isArray(a.lines)) return moved();
        const seen = new Set(), lines = [];
        for (const l of a.lines) { const [i, q] = Array.isArray(l) ? l : []; if (!Number.isInteger(i) || !o.items[i] || seen.has(i) || !Number.isInteger(q) || q < 1 || q > 20) return moved(); seen.add(i); lines.push({ ...o.items[i], qty: q }); }
        for (const l of lines) { const k = stockOf(s, l.id), more = sumOf(lines, l.id, 'qty') - sumOf(o.items, l.id, 'qty'); if (more > 0 && k.qty != null && more > k.qty) return no('No more ' + l.name + ' in stock'); }
        if (!lines.length) { setStatus(s, o, 'CANCELLED'); o.cancelledBy = 'counter'; return { ok: true, cancelled: true }; }
        restock(s, o.items, lines); o.items = lines; o.edited = now(); return { ok: true };
      }
      case 'pay': case 'payTable': {
        if (!['cash', 'qr'].includes(a.how)) return no('That did not work. Please try again.');
        const list = t === 'pay' ? [o] : (Array.isArray(a.ids) ? [...new Set(a.ids)] : []).map(i => s.orders.find(x => x.id === i && x.table === a.table)); if (!list.length || list.includes(null) || list.includes(undefined)) return gone();
        const due = list.reduce((n, x) => n + dueOf(x), 0);
        if (!due) return no(t === 'pay' ? 'Nothing left to pay on ' + o.id : 'Nothing left to pay', 'paid');
        /* only the amount that was on the screen is recorded */
        if (due !== a.shown) return no('This bill just changed. Please check it again.', 'changed');
        list.forEach(x => { if (dueOf(x)) Object.assign(x, { paid: true, paidAmt: orderTotal(x), paidAt: now(), pay: a.how }); });
        new Set(list.map(x => x.table)).forEach(x => billDone(s, x)); return { ok: true, got: due };
      }
      case 'refund': {
        if (!o) return gone(); if (!o.paid || o.refunded || ACTIVE.includes(o.status)) return moved(); const amt = tookOf(o); if (a.shown !== amt) return no('This refund just changed. Please check it again.', 'changed');
        Object.assign(o, { refunded: true, refundAmt: amt, refundedAt: now() }); return { ok: true, got: amt };
      }
      case 'giveback': if (!o) return gone(); if (!backOf(o) || backOf(o) !== a.shown) return moved(); o.paidAmt = orderTotal(o); return { ok: true };
      case 'done': { const n = s.asks.length; s.asks = s.asks.filter(x => String(x.id) !== String(a.ask)); return n === s.asks.length ? no('Someone already cleared that request', 'moved') : { ok: true }; }
      /* ----- stock ----- */
      case 'stock': {
        if (!M.ALLCATS.some(c => c.items.some(i => i.id === a.dish))) return no('That dish is no longer on the menu');
        s.stock = s.stock || {}; s.out = s.out || {}; const st = { ...(s.stock[a.dish] || {}) };
        if (a.level !== undefined) { if (!['in', 'low', 'out'].includes(a.level)) return no('That did not work. Please try again.'); st.level = a.level; }
        if (a.qty !== undefined) { if (a.qty === null) delete st.qty; else if (!Number.isInteger(a.qty) || a.qty < 0 || a.qty > 999) return no('Please type the count as a number'); else st.qty = a.qty; }
        if (st.level === 'out') s.out[a.dish] = true; else delete s.out[a.dish];
        s.stock[a.dish] = st; return { ok: true };
      }
      /* ----- owner: menu ----- */
      case 'addCat': case 'editCat': {
        const E = s.edits || {}, name = str(a.name, 40), c = M.ALLCATS.find(x => x.id === a.cat);
        if (t === 'editCat' && !c) return no('That category was just deleted'); if (name.length < 2) return no('Please type a category name'); if (!ALLGROUPS.includes(a.group)) return no('Please choose a menu section');
        if (M.ALLCATS.some(x => x.id !== a.cat && x.name.toLowerCase() === name.toLowerCase())) return no('There is already a category with that name');
        s.edits = E;
        if (t === 'addCat') { if (!/^cat-[a-z0-9]{4,24}$/.test(a.cat) || c || (E.cats || []).length >= 60) return no('That did not work. Please try again.'); (E.cats = E.cats || []).push({ id: a.cat, name, group: a.group }); return { ok: true }; }
        const mine = (E.cats || []).find(x => x.id === a.cat); if (mine) Object.assign(mine, { name, group: a.group }); else { (E.cn = E.cn || {})[a.cat] = name; (E.cg = E.cg || {})[a.cat] = a.group; } return { ok: true };
      }
      case 'delCat': {
        const c = M.ALLCATS.find(x => x.id === a.cat); if (!c) return no('That category was already deleted'); if (M.MENU.length === 1 && c.items.length) return no('The menu needs at least one category with dishes');
        const E = s.edits = s.edits || {}; if (!c.custom) (E.rmCat = E.rmCat || {})[c.id] = 1; E.cats = (E.cats || []).filter(x => x.id !== c.id); E.items = (E.items || []).filter(x => x.catId !== c.id); return { ok: true };
      }
      case 'addDish': case 'editDish': {
        const name = str(a.name, 60), c = M.ALLCATS.find(x => x.id === a.cat), it = own(M.BY_ID, a.dish);
        if (t === 'editDish' && !it) return no('That dish was just deleted'); if (name.length < 2) return no('Please type the dish name'); if (!c) return no('That category was just deleted. Please choose another.');
        if (c.items.some(x => x.id !== a.dish && x.name.toLowerCase() === name.toLowerCase()) && !(it && it.catId === a.cat && it.name === name)) return no('That category already has a dish with this name');
        let vs;
        if (Array.isArray(a.variants)) { vs = a.variants.map(v => ({ label: str(v && v.label, 20), price: v && v.price })); if (vs.length !== 2 && !(it && it.variants && it.variants.length === vs.length)) return no('That did not work. Please try again.'); if (vs.some(v => !v.label) || new Set(vs.map(v => v.label.toLowerCase())).size < vs.length) return no('Every size needs its own name'); }
        if (t === 'editDish' && !!it.variants !== !!vs) return no('This dish just changed. Please open it again.');
        if (vs ? vs.some(v => !RATE(v.price)) : !RATE(a.price)) return no('Prices go from 1 to ' + MAXP);
        const E = s.edits = s.edits || {}, price = vs ? vs[0].price : a.price;
        if (t === 'addDish') { if (!/^dish-[a-z0-9]{4,24}$/.test(a.dish) || it || (E.items || []).length >= 400) return no('That did not work. Please try again.'); (E.items = E.items || []).push({ id: a.dish, catId: c.id, name, price, ...(vs ? { variants: vs } : {}) }); return { ok: true }; }
        const ch = vs ? { name, variants: vs, catId: c.id } : { name, price, catId: c.id }, mine = (E.items || []).find(x => x.id === a.dish);
        if (mine) Object.assign(mine, ch); else (E.ch = E.ch || {})[a.dish] = ch; return { ok: true };
      }
      case 'delDish': {
        if (!own(M.BY_ID, a.dish)) return no('That dish was already deleted'); if (M.ITEMS.length < 2) return no('The menu needs at least one dish');
        const E = s.edits = s.edits || {}; if ((E.items || []).some(x => x.id === a.dish)) E.items = E.items.filter(x => x.id !== a.dish); else (E.rm = E.rm || {})[a.dish] = 1; return { ok: true };
      }
      case 'menuBack': s.edits = {}; return { ok: true };
      case 'reset': { ['edits', 'stock', 'out'].forEach(k => { delete s[k]; }); Object.assign(s, seed(), { resetAt: now() }); return { ok: true }; }
      /* ----- the Play button, only when the page runs on its own ----- */
      case 'play': { if (!who.free || !o) return gone(); const nx = [...ACTIVE, 'SERVED'][ACTIVE.indexOf(o.status) + 1]; if (!ACTIVE.includes(o.status)) return moved(); setStatus(s, o, nx); return { ok: true, to: nx }; }
    }
    return no('That did not work. Please try again.');
  }

  return { TABLES, CLOSED, ACTIVE, STATUS, BILL, MAXP, ALLGROUPS, now, setSkew, orderTotal, dueOf, backOf, tookOf, owesRefund, dayStart, isToday, serveTimes, tableOrders, menuOf, stockOf, seed, clean, freshen, prune, viewOf, act, slug };
};
if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.CKLogic = make(root.CK_MENU, root.CK_NOTES, root.CK_TABLES);
})(typeof window !== 'undefined' ? window : globalThis);

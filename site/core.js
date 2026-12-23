/* Shared by the guest page and the staff screen: saved requests, dates, the calendar, sheet and toast. */
window.CKE = (() => {
  const KEY = 'ck-events-v1', MINE = 'ck-events-mine';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TYPES = {
    wedding: { name: 'Wedding function', kinds: ['Wedding', 'Reception', 'Engagement', 'Haldi', 'Mehendi', 'Sangeet', 'Groom or bride to be'] },
    birthday: { name: 'Birthday', kinds: ["Kids' birthday", 'Milestone birthday', 'Surprise party'] },
    anniversary: { name: 'Anniversary', kinds: ['First', 'Silver jubilee', 'Golden jubilee'] },
    family: { name: 'Family gathering', kinds: ['Festival', 'Reunion', 'Baby shower', 'Naming ceremony', 'Retirement'] },
    office: { name: 'Office party', kinds: ['Team lunch', 'Celebration', 'Meeting with food', 'Farewell'] },
    catering: { name: 'Catering at your place', kinds: ['Function at home', 'Wedding', 'Office', 'Puja'] },
  };
  const PLACES = ['Courtyard garden', 'Arch hall, indoors', 'Resort lawn or hall', 'Not sure yet'];
  const TIMES = ['Lunch', 'Evening', 'All day', 'Not sure yet'];
  const SERVE = ['Buffet', 'Served at the table', 'Not sure yet'];
  const NEEDS = ['Some guests eat Jain food', 'No onion or garlic', 'Less spicy for kids'];
  const EXTRAS = ['Decoration', 'Cake', 'Music', 'Photographer', 'Rooms for guests'];
  const STATUS = { NEW: 'New', TALKING: 'In talks', CONFIRMED: 'Confirmed', DONE: 'Done', CANCELLED: 'Cancelled' };
  const OPEN = ['NEW', 'TALKING', 'CONFIRMED'];

  /* ---- saving: every change re-reads what is saved first, so two open tabs don't undo each other ---- */
  let mem = null, memMine = [], kept = true;
  const blank = () => ({ v: 1, seq: 0, reqs: [], full: {} });
  const good = r => r && typeof r === 'object' && typeof r.id === 'string' && TYPES[r.type] && /^\d{4}-\d\d-\d\d$/.test(r.date) && STATUS[r.status];
  function read() {
    if (mem) return mem;
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (!d || !Array.isArray(d.reqs)) return blank();
      return { v: 1, seq: Number(d.seq) || 0, reqs: d.reqs.filter(good), full: d.full && typeof d.full === 'object' && !Array.isArray(d.full) ? d.full : {} };
    } catch { return blank(); }
  }
  function write(fn) {
    const s = read(), out = fn(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); mem = null; } catch { mem = s; kept = false; }
    return out;
  }
  const mine = () => { try { const m = JSON.parse(localStorage.getItem(MINE)); return Array.isArray(m) ? m : memMine; } catch { return memMine; } };
  function addMine(id) { const m = [...new Set([...mine(), id])]; memMine = m; try { localStorage.setItem(MINE, JSON.stringify(m)); } catch {} }
  const log = (r, by, text) => { (r.log = Array.isArray(r.log) ? r.log : []).push({ at: Date.now(), by, text }); r.changed = Date.now(); };

  /* ---- dates: always the visitor's own calendar day ---- */
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const nice = s => { const d = day(s); return `${WD[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
  const long = s => { const d = day(s); return `${WD[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const shift = (ym, n) => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); };

  /* one month. o: sel, min, max, full{}, dots{date:[status]}, pickAny (staff can open any day) */
  function cal(ym, o) {
    const [y, m] = ym.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate(), t = today();
    const pad = (first + 6) % 7;
    let focus = o.sel && o.sel.startsWith(ym) ? o.sel : null, cells = '';
    for (let i = 0; i < pad; i++) cells += '<span></span>';
    for (let i = 1; i <= n; i++) {
      const d = `${ym}-${String(i).padStart(2, '0')}`, out = (o.min && d < o.min) || (o.max && d > o.max), full = !!o.full[d], off = !o.pickAny && (out || full);
      if (!focus && !off && d >= t) focus = d;
      const dots = (o.dots && o.dots[d] || []).slice(0, 4), sel = d === o.sel;
      cells += `<button type="button" data-day="${d}" class="${[sel && 'sel', full && 'full', d === t && 'today'].filter(Boolean).join(' ')}" ${off ? 'aria-disabled="true"' : ''} aria-pressed="${sel}" aria-label="${long(d)}${full ? ', full' : ''}${dots.length ? `, ${dots.length} request${dots.length > 1 ? 's' : ''}` : ''}" tabindex="${d === focus ? 0 : -1}">${i}${dots.length ? `<i>${dots.map(x => `<u class="${x === 'CONFIRMED' ? 'ok' : ''}"></u>`).join('')}</i>` : ''}</button>`;
    }
    const arrow = (n, dis, label, p) => `<button type="button" data-month="${n}" aria-label="${label}" ${dis ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
    return `<div class="cal" role="group" aria-label="Calendar"><div class="cal-top">${arrow(-1, o.min && ym <= o.min.slice(0, 7), 'Previous month', 'M15 5l-7 7 7 7')}<b aria-live="polite">${MON[m - 1]} ${y}</b>${arrow(1, o.max && ym >= o.max.slice(0, 7), 'Next month', 'M9 5l7 7-7 7')}</div><div class="cal-g">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span aria-hidden="true">${x}</span>`).join('')}${cells}</div></div>`;
  }
  /* arrow keys move between days */
  document.addEventListener('keydown', e => {
    const b = e.target.closest?.('.cal-g button'); if (!b) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
    e.preventDefault();
    const box = b.closest('[data-cal]'), to = plus(b.dataset.day, step);
    let n = $(`[data-day="${to}"]`, box);
    if (!n) { const go = $(`[data-month="${step > 0 ? 1 : -1}"]`, box); if (!go || go.disabled) return; go.click(); n = $(`[data-day="${to}"]`, box); }
    if (n) { $$('.cal-g button', box).forEach(x => x.tabIndex = -1); n.tabIndex = 0; n.focus(); }
  });

  function phone(raw) {
    const s = String(raw).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966);
    if (/[^\d\s+().-]/.test(s)) return null;
    let d = s.replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d[0] === '0') d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) && !/^(\d)\1{9}$/.test(d) ? d : null;
  }
  const nicePhone = p => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
  const title = r => r.kind ? (TYPES[r.type].name === r.kind ? r.kind : `${TYPES[r.type].name}: ${r.kind}`) : TYPES[r.type].name;
  const people = n => `${Number(n).toLocaleString('en-IN')} guests`;
  const where = r => r.type === 'catering' ? r.address : r.place;
  const money = n => '₹' + Number(n).toLocaleString('en-IN');
  const quote = r => r.quote ? `${money(r.quote)}${r.per === 'plate' ? ' per plate' : ' in total'}` : '';
  function text(r) {
    return [`Event request ${r.id}`, title(r), `Date: ${long(r.date)}${r.flex ? ' (can move a few days)' : ''}`, `Time: ${r.time}`, `Guests: ${r.guests}`, `Where: ${where(r)}`,
      `Food: ${r.serve}`, r.dishes.length ? `Dishes: ${r.dishes.join(', ')}` : 'Dishes: please suggest a menu', r.needs.length && `Please note: ${r.needs.join(', ')}`,
      r.extras.length && `Also asking about: ${r.extras.join(', ')}`, r.notes && `Notes: ${r.notes}`, `Name: ${r.name}`, `Phone: ${nicePhone(r.phone)}`].filter(Boolean).join('\n');
  }

  /* ---- toast and sheet ---- */
  let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
  let back = null, closing = 0;
  function sheet(html) {
    const s = $('#sheet'); clearTimeout(closing); if (s.hidden) back = document.activeElement;
    s.classList.remove('bye'); $('#sheetBody').innerHTML = html; s.hidden = false; document.documentElement.style.overflow = 'hidden'; $('.panel', s).scrollTop = 0; $('.panel', s).focus({ preventScroll: true });
  }
  function unsheet(now) {
    const s = $('#sheet'); if (s.hidden) return; document.documentElement.style.overflow = '';
    const end = () => { s.hidden = true; s.classList.remove('bye'); $('#sheetBody').innerHTML = ''; };
    clearTimeout(closing); if (now) end(); else { s.classList.add('bye'); closing = setTimeout(end, 290); }
    if (back && back.isConnected) back.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) unsheet(); });
  document.addEventListener('keydown', e => {
    const s = $('#sheet'); if (s.hidden) return;
    if (e.key === 'Escape') return unsheet();
    if (e.key !== 'Tab') return;
    const f = $$('button,input,textarea,select,a[href]', s).filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return;
    const a = document.activeElement;
    if (e.shiftKey && (a === f[0] || !f.includes(a))) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  });
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); toast('Copied'); }
    catch { sheet(`<h2 id="sheetTitle">Copy this text</h2><div class="field"><label for="copyBox">Press and hold, then copy</label><textarea id="copyBox" rows="12" readonly>${esc(t)}</textarea></div>`); $('#copyBox').select(); }
  }
  return { $, $$, esc, KEY, TYPES, PLACES, TIMES, SERVE, NEEDS, EXTRAS, STATUS, OPEN, read, write, mine, addMine, log, iso, day, today, plus, nice, long, shift, cal, phone, nicePhone, title, people, where, money, quote, text, toast, sheet, unsheet, copy, isKept: () => kept };
})();

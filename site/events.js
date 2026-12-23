/* Guest side: the lit windows, the five-step planner, and "My requests". */
(() => {
  const { $, $$, esc, TYPES, PLACES, TIMES, SERVE, NEEDS, EXTRAS, STATUS, OPEN, read, write, mine, addMine, log, today, plus, nice, long, shift, cal, phone, nicePhone, title, people, where, quote, text, toast, sheet, unsheet, copy, isKept } = CKE;
  const CFG = window.CKE_CONFIG, LIVE = CFG.mode === 'live', MENU = window.CKE_MENU;
  const STEPS = ['Occasion', 'Date', 'Food', 'You', 'Check'];
  const DRAFT = 'ck-events-draft';
  const empty = () => ({ type: '', kind: '', place: '', address: '', date: '', time: '', flex: false, guests: '', serve: '', dishes: [], needs: [], extras: [], name: '', phone: '', notes: '' });
  let D = empty(), step = 0, far = 0, ym = '', course = MENU[0].id, editing = null, done = null, dir = 1, seen = {};
  const minDate = () => plus(today(), 1), maxDate = () => plus(today(), 548);

  /* a half-filled form survives a reload, in this tab only */
  const keep = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify({ D, step, far, editing })); } catch {} };
  function restore(o) {
    if (!o || !o.D || typeof o.D !== 'object') return;
    const e = empty(); for (const k in e) if (typeof o.D[k] === typeof e[k] && Array.isArray(o.D[k]) === Array.isArray(e[k])) e[k] = o.D[k];
    if (e.type && !TYPES[e.type]) e.type = '';
    D = e; editing = typeof o.editing === 'string' && read().reqs.some(r => r.id === o.editing) ? o.editing : null;
    far = Math.min(4, Math.max(0, o.far | 0)); step = Math.min(far, Math.max(0, o.step | 0));
    for (let i = 0; i < step; i++) if (Object.keys(check(i)).length) { step = far = i; break; }
  }

  const LEAF = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26C4 13 12 5 27 5c0 14-8 23-21 21z"/><path d="M6 26 18 14" fill="none"/></svg>';
  const heap = { drinks: ['#d9692f', '#f2a93b', '#9db09a'], soup: ['#b9521f', '#d9692f', '#e2c29a'], starters: ['#c4571f', '#e08a3a', '#7fa37a'], paneer: ['#d9692f', '#f6efe2', '#b9521f'], sabzi: ['#5e7a5b', '#7fa37a', '#d9692f'], dal: ['#e0a63a', '#f2c46b', '#a8653b'], bread: ['#e2c29a', '#f3dfbd', '#a8653b'], rice: ['#f6efe2', '#f2c46b', '#7fa37a'], chinese: ['#e2b06a', '#f2c46b', '#5e7a5b'], sides: ['#f6efe2', '#9db09a', '#d9692f'], sweet: ['#8a5a35', '#f6efe2', '#c98a5a'] };
  const brass = (id, big) => {
    const [a, b, c] = heap[id] || heap.paneer;
    return `<svg class="${big ? 'brass' : ''}" viewBox="0 0 128 118" aria-hidden="true">${big ? '' : '<path class="niche" d="M12 112V52a52 50 0 0 1 104 0v60z"/>'}
      <path class="steam" d="M54 46q-5-7 0-13t0-13M72 46q-5-7 0-13t0-13"/>
      <g class="food"><ellipse cx="64" cy="66" rx="38" ry="12" fill="${a}"/><circle cx="46" cy="60" r="8" fill="${b}"/><circle cx="62" cy="56" r="9" fill="${a}"/><circle cx="80" cy="60" r="8" fill="${b}"/><circle cx="54" cy="55" r="4" fill="${c}"/><circle cx="74" cy="54" r="4" fill="${c}"/></g>
      <g class="lid"><path d="M22 66a42 34 0 0 1 84 0z" fill="#d6a350"/><path d="M34 60a32 24 0 0 1 24-20" stroke="#f8e3ac" stroke-width="4.500" stroke-linecap="round" fill="none"/><path d="M55 32q9-13 18 0" fill="none" stroke="#b07a33" stroke-width="4" stroke-linecap="round"/></g>
      <path d="M18 66h92v8H18z" fill="#f2c980"/><path d="M22 74h84q-1 18-16 18H38q-15 0-16-18z" fill="#c08a3f"/><path d="M30 78q2 9 12 10" stroke="#f3d28d" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M30 92l-5 20M98 92l5 20M25 106h78" stroke="#a87430" stroke-width="4" stroke-linecap="round" fill="none"/><path class="flick" d="M64 105c-5-4-2-8 0-12 2 4 5 8 0 12z" fill="#f2a93b"/></svg>`;
  };

  const radios = (name, list, val, label) => `<div class="chips" role="radiogroup" aria-label="${esc(label)}">${list.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<label><input type="radio" name="${name}" value="${esc(v)}" ${val === v ? 'checked' : ''}><span>${esc(l)}</span></label>`; }).join('')}</div>`;
  const checks = (name, list, val) => `<div class="chips">${list.map(x => `<label><input type="checkbox" name="${name}" value="${esc(x)}" ${val.includes(x) ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div>`;
  const err = id => `<p class="err" id="e-${id}" role="alert"></p>`;
  const group = (legend, body, id, hint) => `<fieldset class="grp" id="g-${id}"><legend class="${id === 'type' ? 'sr' : ''}">${legend}${hint ? ` <span class="hint">${hint}</span>` : ''}</legend>${body}${err(id)}</fieldset>`;

  const VIEW = [
    () => `<h3 tabindex="-1">What's the occasion?</h3>
      ${group('Occasion', radios('type', Object.entries(TYPES).map(([k, t]) => [k, t.name]), D.type, 'Occasion'), 'type')}
      <div id="more1">${more1()}</div>`,
    () => `<h3 tabindex="-1">When, and how many people?</h3>
      ${group('Date', `<div id="calBox" data-cal>${calHTML()}</div><p class="hint" id="dateSays" aria-live="polite">${dateSays()}</p>`, 'date')}
      <div class="chips" style="margin-top:10px"><label><input type="checkbox" name="flex" ${D.flex ? 'checked' : ''}><span>This date can move by a few days</span></label></div>
      ${group('Time', radios('time', TIMES, D.time, 'Time'), 'time')}
      ${group('Guests', `<div class="guests"><button type="button" data-g="-10" aria-label="10 fewer guests">−</button><input id="guests" name="guests" inputmode="numeric" autocomplete="off" aria-label="Number of guests" maxlength="5" value="${esc(D.guests)}" placeholder="0"><button type="button" data-g="10" aria-label="10 more guests">+</button></div>
        <div class="chips" id="gq">${[25, 50, 100, 200, 500].map(n => `<label><input type="radio" name="gq" value="${n}" ${Number(D.guests) === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`, 'guests', 'a rough count is fine')}`,
    () => `<h3 tabindex="-1">What would you like to eat?</h3><p class="sub">Tap a brass dish and choose from Mitahara's own menu, or skip ahead and ask for a suggestion.</p>
      <div class="buffet"><div class="dishes" id="dishes" role="group" aria-label="Courses">${MENU.map(dishBtn).join('')}</div></div>
      <div id="courseBox">${courseHTML()}</div><div id="pickedBox">${pickedHTML()}</div>
      ${group('How should it be served?', radios('serve', SERVE, D.serve, 'Serving style'), 'serve')}
      ${group('Anything the kitchen should know?', checks('needs', NEEDS, D.needs), 'needs', 'optional')}`,
    () => `<h3 tabindex="-1">Who should Mitahara call?</h3>
      <div class="field"><label for="name">Your name</label><input id="name" name="name" autocomplete="name" maxlength="60" value="${esc(D.name)}">${err('name')}</div>
      <div class="field"><label for="phone">Mobile number</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(D.phone)}" placeholder="10 digits">${err('phone')}</div>
      ${group('Ask about these too', checks('extras', EXTRAS, D.extras), 'extras', 'optional')}
      <div class="field"><label for="notes">Anything else? <span class="hint">optional</span></label><textarea id="notes" name="notes" maxlength="500">${esc(D.notes)}</textarea></div>
      ${LIVE ? '' : '<p class="note">This is a demo, so use a made-up name and number.</p>'}`,
    () => `<h3 tabindex="-1">Check your request</h3>
      <dl class="review">${[['Occasion', title(D), 0], ['Where', where(D), 0], ['Date', long(D.date) + (D.flex ? '\nCan move by a few days' : '') + '\n' + D.time, 1], ['Guests', people(D.guests), 1], ['Food', D.serve + '\n' + (D.dishes.length ? D.dishes.join(', ') : 'Suggest a menu for us') + (D.needs.length ? '\n' + D.needs.join(', ') : ''), 2], ['Also asking about', [D.extras.join(', '), D.notes].filter(Boolean).join('\n'), 3], ['Contact', `${D.name}\n${nicePhone(phone(D.phone) || '')}`, 3]].filter(x => x[1]).map(([a, b, s]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd><button class="link" type="button" data-step="${s}" aria-label="Change ${a.toLowerCase()}">Change</button></div>`).join('')}</dl>
      ${editing && was()?.status === 'CONFIRMED' ? '<p class="note warn">This event was confirmed. Saving a change means it has to be confirmed again.</p>' : ''}
      <p class="note">${LIVE ? 'Next, WhatsApp opens with this written out. Press send there so Mitahara gets it.' : 'The date is only a request until Mitahara confirms it.'}</p>${err('send')}`,
  ];
  const more1 = () => !D.type ? '' : `
      ${group('Which one?', radios('kind', TYPES[D.type].kinds, D.kind, 'Which one'), 'kind', 'optional')}
      ${D.type === 'catering' ? `<div class="field"><label for="address">Where is it?</label><input id="address" name="address" autocomplete="street-address" maxlength="160" placeholder="Venue or area, and town" value="${esc(D.address)}">${err('address')}</div>`
      : group('Where would you like it?', radios('place', PLACES, D.place, 'Where'), 'place')}`;
  const calHTML = () => { ym = ym || (D.date || minDate()).slice(0, 7); return cal(ym, { sel: D.date, min: minDate(), max: maxDate(), full: read().full }); };
  const dateSays = () => D.date ? `${long(D.date)}` : LIVE ? 'Mitahara will tell you if your date is free.' : 'Crossed-out dates are full.';
  const inCourse = c => c.dishes.filter(x => D.dishes.includes(x)).length;
  const dishBtn = c => { const n = inCourse(c); return `<button type="button" class="dish ${c.id === course ? 'now' : ''} ${n ? 'has' : ''}" data-course="${c.id}" aria-pressed="${c.id === course}">${brass(c.id)}<span class="tag">${esc(c.name)}<small>${n ? n + ' chosen' : 'Open'}</small></span></button>`; };
  const courseHTML = () => { const c = MENU.find(x => x.id === course); return `<div class="menuchips"><h4>${esc(c.name)}</h4>${checks('dish', c.dishes, D.dishes)}</div>`; };
  const pickedHTML = () => D.dishes.length ? `<p class="lab" style="margin-top:14px">On your buffet: ${D.dishes.length} dish${D.dishes.length > 1 ? 'es' : ''}</p><div class="picked">${D.dishes.map(x => `<button type="button" data-drop="${esc(x)}" aria-label="Remove ${esc(x)}">${esc(x)}</button>`).join('')}<button type="button" class="link" data-dropall style="background:none">Clear all</button></div>` : '';
  const was = () => editing && read().reqs.find(r => r.id === editing);

  /* what's missing on a step: { field: message } */
  function check(i) {
    const e = {};
    if (i === 0) {
      if (!D.type) e.type = 'Choose an occasion to go on.';
      else if (D.type === 'catering') { if (D.address.trim().length < 4) e.address = 'Add the venue or area, so Mitahara knows how far it is.'; }
      else if (!D.place) e.place = 'Choose a place, or "Not sure yet".';
    }
    if (i === 1) {
      const same = was()?.date === D.date;
      if (!/^\d{4}-\d\d-\d\d$/.test(D.date)) e.date = 'Choose a date.';
      else if (D.date < minDate()) e.date = 'That date has passed or is too soon. Choose a later one.';
      else if (D.date > maxDate()) e.date = 'That date is too far ahead. Choose one in the next 18 months.';
      else if (read().full[D.date] && !same) e.date = 'That date is full now. Choose another one.';
      if (!D.time) e.time = 'Choose a time, or "Not sure yet".';
      const g = String(D.guests).trim();
      if (!/^\d+$/.test(g) || Number(g) < 2) e.guests = 'Enter the number of guests, 2 or more.';
      else if (Number(g) > 5000) e.guests = 'Enter 5,000 guests or fewer.';
    }
    if (i === 2 && !D.serve) e.serve = 'Choose how it should be served, or "Not sure yet".';
    if (i === 3) {
      if (!/\p{L}.*\p{L}/u.test(D.name.trim())) e.name = 'Enter your name.';
      if (!phone(D.phone)) e.phone = 'Enter a 10-digit Indian mobile number, like 98765 43210.';
    }
    return e;
  }
  function show(e) {
    $$('.err', $('#planner')).forEach(x => x.textContent = ''); $$('[aria-invalid]', $('#planner')).forEach(x => x.removeAttribute('aria-invalid'));
    let first;
    for (const k in e) {
      const p = $('#e-' + k); if (!p) continue; p.textContent = e[k];
      const f = $('#' + k) || $(`#g-${k} input, #g-${k} [data-day][tabindex="0"]`);
      if (f && f.matches('input:not([type=radio]),textarea')) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'e-' + k); }
      first = first || f || p;
    }
    if (first) { first.focus({ preventScroll: true }); (first.closest('.grp,.field') || first).scrollIntoView({ block: 'center', behavior: 'smooth' }); const b = $('.pfoot .sun'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    return !first;
  }

  function invite() {
    const rows = [['Occasion', D.type && title(D)], ['Where', D.type && where(D)], ['Date', D.date && nice(D.date) + (D.time && D.time !== 'Not sure yet' ? `, ${D.time.toLowerCase()}` : '')], ['Guests', Number(D.guests) > 1 && people(D.guests)], ['Food', (D.dishes.length ? `${D.dishes.length} dish${D.dishes.length > 1 ? 'es' : ''}` : '') + (D.serve && D.serve !== 'Not sure yet' ? `${D.dishes.length ? ', ' : ''}${D.serve.toLowerCase()}` : '')]];
    return `<h3>${D.name.trim() ? esc(D.name.trim()) + "'s event" : 'Your event'}</h3><dl>${rows.map(([a, b]) => { const f = b && seen[a] !== b; seen[a] = b; return `<div><dt>${a}</dt><dd class="${b ? (f ? 'new' : '') : 'no'}">${b ? esc(b) : 'Not chosen'}</dd></div>`; }).join('')}</dl>`;
  }
  const upInvite = () => { const x = $('#invite'); if (x) x.innerHTML = invite(); };

  function draw(move) {
    const P = $('#planner');
    if (done) { P.innerHTML = `<div class="card">${sentHTML(done)}</div>`; if (move) land(); return; }
    P.innerHTML = `<div class="pgrid"><form class="card" id="pform" novalidate>
      <div class="vine"><span class="stem"><i style="transform:scaleX(${step / 4})"></i></span>${STEPS.map((s, i) => `<button type="button" data-step="${i}" class="${i === step ? 'now' : i < step || i <= far && !Object.keys(check(i)).length ? 'done' : ''}" ${i > far ? 'disabled' : ''} ${i === step ? 'aria-current="step"' : ''}>${LEAF}${s}</button>`).join('')}</div>
      ${editing ? `<div class="editing">Changing request ${esc(editing)}<button class="link" type="button" data-stopedit>Keep it as it was</button></div>` : ''}
      <div class="step ${move ? 'go' : ''}" style="--dx:${dir * 26}px">${VIEW[step]()}</div>
      <div class="pfoot">${step ? '<button class="btn ghost" type="button" data-back>Back</button>' : ''}<button class="btn sun" type="submit">${step < 4 ? 'Next: ' + ['date and guests', 'food', 'your details', 'check it'][step] : editing ? 'Save the change' : LIVE ? 'Send on WhatsApp' : 'Send request'}</button></div>
    </form><aside class="invite" id="invite" aria-label="Your event so far">${invite()}</aside></div>`;
    if (step === 2) centre();
    if (move) land();
  }
  const land = () => { const h = $('#planner h3'); h?.focus({ preventScroll: true }); const y = $('#planner').getBoundingClientRect().top; if (y < 60 || y > innerHeight * .55) scrollTo({ top: scrollY + y - 78, behavior: 'smooth' }); };
  const centre = () => { const b = $('.dish.now'), w = $('#dishes'); if (b && w) w.scrollTo({ left: b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); };
  function go(i) { dir = i < step ? -1 : 1; step = i; far = Math.max(far, i); if (i === 1) ym = ''; keep(); draw(true); }

  function sentHTML(id) {
    const r = read().reqs.find(x => x.id === id);
    if (!r) return `<div class="sent"><div class="sent-top"><h3 tabindex="-1">That request isn't saved here any more</h3></div><div class="acts"><button class="btn" type="button" data-again>Start a new one</button></div></div>`;
    const petals = Array.from({ length: 16 }, (_, i) => `<i class="petal" style="left:${4 + i * 6}%;--x:${(i % 5 - 2) * 22}px;animation-delay:${i % 6 * .18}s;${i % 3 ? '' : 'background:#d9692f'}"></i>`).join('');
    return `<div class="sent"><div class="sent-top">${petals}${brass('paneer', 1)}<h3 tabindex="-1">${r.edited ? 'Change saved' : 'Request saved'}</h3>
      <p>${LIVE ? 'Press send in WhatsApp so Mitahara gets it. The date is yours once they confirm.' : 'In the real version Mitahara would now get this and call back. This is a demo, so nobody was contacted.'}</p></div>
      <p class="ref">${esc(r.id)}</p><p class="hint">${esc(title(r))}, ${nice(r.date)}, ${people(r.guests)}</p>
      ${isKept() ? '' : '<p class="note" style="margin-inline:16px">This browser blocks saving, so the request will be gone when you close the page. Copy it first.</p>'}
      <div class="acts">${LIVE ? `<a class="btn sun" href="${esc(wa(r))}" target="_blank" rel="noopener">Open WhatsApp</a>` : ''}<a class="btn ${LIVE ? 'ghost' : ''}" href="#my-requests">See my requests</a><button class="btn ghost" type="button" data-copy="${esc(r.id)}">Copy it</button><button class="btn ghost" type="button" data-again>Plan another</button></div></div>`;
  }
  /* on the real site each phone counts by itself, so numbers there are random and don't repeat */
  const newId = s => { let i; do i = 'MK-' + Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join(''); while (s.reqs.some(r => r.id === i)); return i; };
  const waText = t => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(t)}`;
  const wa = r => waText(text(r));

  function send(force) {
    for (let i = 0; i < 4; i++) { const e = check(i); if (Object.keys(e).length) { go(i); setTimeout(() => show(e), 60); return; } }
    const ph = phone(D.phone);
    const twin = !editing && !force && read().reqs.find(r => r.phone === ph && r.date === D.date && r.type === D.type && OPEN.includes(r.status));
    if (twin) return sheet(`<h2 id="sheetTitle">You already asked for this date</h2><p class="lead">${esc(twin.id)}: ${esc(title(twin))}, ${nice(twin.date)}, ${people(twin.guests)}.</p><div class="sfoot"><button class="btn sun" type="button" data-merge="${esc(twin.id)}">Update that request</button><button class="btn ghost" type="button" data-force>Send a second one</button></div>`);
    const f = { type: D.type, kind: TYPES[D.type].kinds.includes(D.kind) ? D.kind : '', place: D.type === 'catering' ? '' : D.place, address: D.type === 'catering' ? D.address.trim() : '', date: D.date, time: D.time, flex: D.flex, guests: Number(D.guests), serve: D.serve, dishes: [...D.dishes], needs: [...D.needs], extras: [...D.extras], name: D.name.trim().replace(/\s+/g, ' '), phone: ph, notes: D.notes.trim() };
    const id = write(s => {
      const old = editing && s.reqs.find(r => r.id === editing);
      if (old) {
        const again = old.status === 'CONFIRMED' || old.status === 'CANCELLED';
        Object.assign(old, f); old.edited = true; if (again) old.status = 'TALKING'; log(old, 'Guest', again ? 'Changed the request, needs confirming again' : 'Changed the request'); return old.id;
      }
      s.seq = Math.max(s.seq, ...s.reqs.map(r => Number(r.id.replace(/\D/g, '')) - 1000 || 0)) + 1;
      const r = { id: LIVE ? newId(s) : 'MK-' + (1000 + s.seq), status: 'NEW', at: Date.now(), quote: 0, per: 'plate', staffNote: '', ...f }; log(r, 'Guest', 'Sent the request'); s.reqs.push(r); return r.id;
    });
    addMine(id); done = id; editing = null; D = { ...empty(), name: f.name, phone: D.phone }; step = far = 0; seen = {}; ym = ''; keep(); drawMine(); draw(true); lightPicked();
    if (LIVE) { const r = read().reqs.find(x => x.id === id); window.open(wa(r), '_blank', 'noopener'); }
  }

  /* ---- my requests ---- */
  function drawMine() {
    const s = read(), ids = mine(), list = s.reqs.filter(r => ids.includes(r.id)).sort((a, b) => OPEN.includes(b.status) - OPEN.includes(a.status) || a.date.localeCompare(b.date));
    const live = list.filter(r => OPEN.includes(r.status)).length;
    $('#my-requests').hidden = !list.length; $('#mineLink').hidden = !list.length; $('#mineCount').textContent = live;
    $('#mineLink').setAttribute('aria-label', `My requests, ${live} open`);
    $('#mineList').innerHTML = list.map(r => { const past = r.date < today(); return `<article class="req"><div class="r1"><span class="hint">${esc(r.id)}</span><span class="badge ${r.status}">${STATUS[r.status]}</span></div><h3>${esc(title(r))}</h3><p><b class="sdate">${nice(r.date)}</b>, ${esc(r.time.toLowerCase())}</p><p>${people(r.guests)}, ${esc(where(r))}</p>${quote(r) ? `<p class="quote">Quote: ${quote(r)}</p>` : ''}
      <div class="racts">${OPEN.includes(r.status) && !past ? `<button class="link" type="button" data-edit="${esc(r.id)}">Change</button><button class="link" type="button" data-copy="${esc(r.id)}">Copy</button><button class="link warn" type="button" data-cancel="${esc(r.id)}">Cancel</button>` : r.status === 'CANCELLED' && !past ? `<button class="link" type="button" data-edit="${esc(r.id)}">Ask again</button>` : ''}</div></article>`; }).join('');
  }
  function edit(id) {
    const r = read().reqs.find(x => x.id === id); if (!r) return drawMine();
    D = { ...empty() }; for (const k in D) if (r[k] !== undefined) D[k] = Array.isArray(r[k]) ? [...r[k]] : r[k];
    D.guests = String(r.guests); editing = id; done = null; seen = {}; step = 0; far = 4; ym = ''; dir = 1; keep(); unsheet(true); draw(true); lightPicked();
    $('#plan').scrollIntoView({ behavior: 'smooth' });
  }
  function fresh(keepWho) { D = { ...empty(), ...(keepWho ? { name: D.name, phone: D.phone } : {}) }; editing = null; done = null; step = far = 0; seen = {}; ym = ''; dir = 1; keep(); lightPicked(); draw(true); }

  const lightPicked = () => $$('#windows article').forEach(a => a.classList.toggle('on', a.dataset.type === D.type));
  function setType(t) { if (D.type !== t) { D.type = t; D.kind = ''; } lightPicked(); }

  /* ---- events ---- */
  document.addEventListener('input', e => {
    const t = e.target; if (!t.closest('#planner')) return;
    const n = t.name;
    if (n === 'guests') { const v = t.value.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/\D/g, ''); if (v !== t.value) t.value = v; D.guests = v; $$('#gq input').forEach(x => x.checked = x.value === v); }
    else if (['name', 'phone', 'notes', 'address'].includes(n)) D[n] = t.value;
    else if (n === 'type') { setType(t.value); $('#more1').innerHTML = more1(); }
    else if (['kind', 'place', 'time', 'serve'].includes(n)) D[n] = t.value;
    else if (n === 'flex') D.flex = t.checked;
    else if (n === 'gq') { D.guests = t.value; $('#guests').value = t.value; }
    else if (['needs', 'extras'].includes(n)) D[n] = t.checked ? [...D[n], t.value] : D[n].filter(x => x !== t.value);
    else if (n === 'dish') { D.dishes = t.checked ? [...new Set([...D.dishes, t.value])] : D.dishes.filter(x => x !== t.value); redish(); }
    const k = n === 'gq' ? 'guests' : n, p = $('#e-' + k); if (p) p.textContent = ''; $('#' + k)?.removeAttribute('aria-invalid');
    keep(); upInvite();
  });
  function redish() {
    MENU.forEach(c => { const b = $(`[data-course="${c.id}"]`), n = inCourse(c); if (!b) return; b.classList.toggle('has', !!n); b.classList.toggle('now', c.id === course); b.setAttribute('aria-pressed', c.id === course); $('small', b).textContent = n ? n + ' chosen' : 'Open'; });
    $('#pickedBox').innerHTML = pickedHTML(); $$('#courseBox input').forEach(x => x.checked = D.dishes.includes(x.value));
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'pform') return; e.preventDefault();
    if (step === 4) return send();
    if (show(check(step))) go(step + 1);
  });
  document.addEventListener('click', e => {
    const t = e.target, a = s => t.closest(`[data-${s}]`), v = (s, k = s) => a(s)?.dataset[k];
    let x;
    if ((x = t.closest('#windows article button'))) { const ty = x.closest('article').dataset.type; if (done) { done = null; } setType(ty); if (step !== 0) { step = 0; } keep(); draw(false); $('#plan').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('#planner h3')?.focus({ preventScroll: true }), 500); return; }
    if (t.closest('#planner')) {
      if (a('back')) return go(step - 1);
      if ((x = v('step')) !== undefined) {
        const to = Number(x); if (to === step) return;
        if (to > step) for (let i = step; i < to; i++) { const er = check(i); if (Object.keys(er).length) { if (i !== step) go(i); setTimeout(() => show(er), i !== step ? 60 : 0); return; } }
        return go(to);
      }
      if ((x = a('month')) && t.closest('#calBox')) { ym = shift(ym, Number(x.dataset.month)); const lab = x.getAttribute('aria-label'); $('#calBox').innerHTML = calHTML(); const c = $('#calBox .cal'); c.style.setProperty('--dx', Number(x.dataset.month) * 18 + 'px'); c.classList.add('in'); $(`#calBox [aria-label="${lab}"]`)?.focus({ preventScroll: true }); return; }
      if ((x = a('day')) && t.closest('#calBox')) {
        if (x.getAttribute('aria-disabled')) { $('#dateSays').textContent = x.classList.contains('full') ? `${long(x.dataset.day)} is full. Choose another date.` : 'Choose a date from tomorrow on.'; return; }
        D.date = x.dataset.day; $('#calBox').innerHTML = calHTML(); $(`#calBox [data-day="${D.date}"]`)?.focus({ preventScroll: true }); $('#dateSays').textContent = dateSays(); $('#e-date').textContent = ''; keep(); upInvite(); return;
      }
      if ((x = v('g'))) { const n = Math.min(5000, Math.max(0, (Number(D.guests) || 0) + Number(x))); D.guests = n ? String(n) : ''; $('#guests').value = D.guests; $('#guests').removeAttribute('aria-invalid'); $('#e-guests').textContent = ''; $$('#gq input').forEach(i => i.checked = i.value === D.guests); keep(); upInvite(); return; }
      if ((x = v('course'))) { course = x; $('#courseBox').innerHTML = courseHTML(); redish(); centre(); return; }
      if ((x = v('drop'))) { D.dishes = D.dishes.filter(d => d !== x); redish(); keep(); upInvite(); ($('#pickedBox button') || $('.dish.now'))?.focus({ preventScroll: true }); return; }
      if (a('dropall')) { D.dishes = []; redish(); keep(); upInvite(); $('.dish.now')?.focus({ preventScroll: true }); return; }
      if (a('stopedit')) { const id = editing; fresh(); toast(`${id} stays as it was`); return; }
      if (a('again')) return fresh(true);
    }
    if (a('force')) { unsheet(true); return send(true); }
    if ((x = v('merge'))) { const d = D; unsheet(true); editing = x; D = d; return send(); }
    if ((x = v('edit'))) return edit(x);
    if ((x = v('copy'))) { const r = read().reqs.find(q => q.id === x); if (r) copy(text(r)); return; }
    if ((x = v('cancel'))) { const r = read().reqs.find(q => q.id === x); if (!r) return drawMine(); return sheet(`<h2 id="sheetTitle">Cancel ${esc(r.id)}?</h2><p class="lead">${esc(title(r))}, ${nice(r.date)}, ${people(r.guests)}. You can ask for it again later.</p><div class="sfoot"><button class="btn sun" type="button" data-docancel="${esc(r.id)}">Cancel this request</button><button class="btn ghost" type="button" data-close>Keep it</button></div>`); }
    if ((x = v('docancel'))) { write(s => { const r = s.reqs.find(q => q.id === x); if (r && OPEN.includes(r.status)) { r.status = 'CANCELLED'; log(r, 'Guest', 'Cancelled the request'); } }); unsheet(); if (editing === x) fresh(); if (done === x) { done = null; draw(false); } drawMine(); if (LIVE) { window.open(waText(`Please cancel event request ${x}.`), '_blank', 'noopener'); toast('Press send in WhatsApp to tell Mitahara'); } else toast(`${x} is cancelled`); }
  });

  /* ---- page switching: #requests is the staff screen, everything else is the guest page ---- */
  let staffLoaded;
  async function route() {
    const staff = location.hash === '#requests' && !LIVE;
    unsheet(true); $('#guest').hidden = staff; $('#staff').hidden = !staff; $('#topnav').hidden = staff;
    document.title = staff ? 'Event requests | Mitahara demo' : 'Wedding, party & catering booking in Jagdalpur | Mitahara';
    if (staff) {
      staffLoaded = staffLoaded || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'staff.js'; s.onload = ok; s.onerror = no; document.body.append(s); });
      try { await staffLoaded; if (location.hash === '#requests') { window.CKE_STAFF.open(); scrollTo(0, 0); } }
      catch { staffLoaded = null; $('#staff').innerHTML = '<div class="wrap staff"><div class="empty"><h3>The staff screen didn\'t load</h3><p>Check the connection, then try again.</p><button class="btn" type="button" onclick="location.reload()">Try again</button></div></div>'; }
    } else { drawMine(); if (done) draw(false); else if (step === 1 && $('#calBox')) $('#calBox').innerHTML = calHTML(); }
  }
  addEventListener('hashchange', async () => { const h = location.hash; await route(); if (h !== '#requests') $(h || '#start')?.scrollIntoView?.({ behavior: 'smooth' }); });
  addEventListener('storage', e => { if (e.key && !e.key.startsWith('ck-events')) return; if (!$('#guest').hidden) { drawMine(); if (step === 1 && $('#calBox') && !$('#calBox').contains(document.activeElement)) $('#calBox').innerHTML = calHTML(); } else window.CKE_STAFF?.refresh(); });

  /* ---- first paint ---- */
  const curve = (x, k) => k ? 90 + Math.sin(x * Math.PI * 2 + 3.4) * 34 - x * 6 : 58 + Math.sin(x * Math.PI * 3.1 + .2) * 40 - (x < .06 || x > .95 ? 14 : 0);
  function bulbs() {
    /* sit each bulb on its wire by asking the drawn path where it is */
    const W = $('.string'), w = W.clientWidth || 1, h = W.clientHeight || 190, n = Math.min(26, Math.round(w / 46)); let out = '';
    $$('path', W).forEach((p, k) => {
      const L = p.getTotalLength ? p.getTotalLength() : 0;
      for (let i = 0; i < n; i++) { const f = (i + .5) / n; let x = f * 1200, y = curve(f, k); if (L) { const q = p.getPointAtLength(L * f); x = q.x; y = q.y; } out += `<i style="left:${(x / 12).toFixed(2)}%;top:${(y / 190 * h).toFixed(1)}px;animation-delay:${(.25 + (k ? 1 - f : f) * 1.5).toFixed(2)}s,${(i % 7 * .5).toFixed(1)}s"></i>`; }
    });
    $('#bulbs').innerHTML = out;
  }
  bulbs(); let rw = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(bulbs, 200); });
  const arts = $$('#windows article');
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { const i = arts.indexOf(x.target); setTimeout(() => x.target.classList.add('lit'), i % 3 * 170); io.unobserve(x.target); } }), { threshold: .35 }); arts.forEach(a => io.observe(a)); } else arts.forEach(a => a.classList.add('lit'));
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(DRAFT)); } catch {}
  restore(saved); lightPicked(); draw(false); route().then(() => { if (location.hash && location.hash !== '#requests') $(location.hash)?.scrollIntoView?.(); });
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ D, step, far, editing })); hot?.ready?.(d => { if (d && d.D) { restore(d); lightPicked(); draw(false); } });
})();

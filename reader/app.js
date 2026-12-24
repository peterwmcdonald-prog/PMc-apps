'use strict';
/* Darllen: Peter's newsletter reader. Articles live on this phone (IndexedDB); what he has read, highlighted and
   noted lives in localStorage with a safe copy in his Google account (see gmail-script/Code.gs). */
const $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('This phone is out of space, so that was not saved.'); return false; } };
const day = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'});
const mins = a => Math.max(1, Math.round(a.words / 230));

/* ---------- what is stored ---------- */
let S = get('darllen', {a: {}}), CFG = get('darllen-set', {}), LINK = get('darllen-link', null), OUT = get('darllen-out', []);
let ARTS = new Map(), SYNC = {busy: false, msg: ''};
const rec = id => S.a[id] || {s: 'w', p: 0, b: 0, hl: [], note: ''};
function edit(id, o) { S.a[id] = Object.assign(rec(id), o, {u: Date.now()}); put('darllen', S); cloudSoon(); return S.a[id]; }
const setCfg = o => { Object.assign(CFG, o); put('darllen-set', CFG); look(); };
const DB = new Promise((ok, no) => {
  const r = indexedDB.open('darllen', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('arts', {keyPath: 'id'}); r.result.createObjectStore('audio'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const db = async (store, mode, f) => { const d = await DB; return new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };

function look() {
  const dark = CFG.theme === 'dark' || (CFG.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.toggleAttribute('data-dark', dark);
  document.documentElement.style.setProperty('--fs', (CFG.size || 19) + 'px');
  $('meta[name=theme-color]').content = dark ? '#0F1620' : '#F4F7FB';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);
let toastT;
function toast(msg, label, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>`;
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, label ? 6000 : 3500);
}

/* ---------- Gmail link ---------- */
async function ask(o, ms = 60000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(o.url || LINK.url, {method: 'POST', body: JSON.stringify(Object.assign({key: LINK && LINK.key}, o, {url: undefined})), signal: c.signal});
    if (!r.ok) throw new Error('Google answered with error ' + r.status);
    let j; try { j = JSON.parse(await r.text()); } catch (e) { throw new Error('That address did not answer as the Gmail link should'); }
    if (j.error === 'key') throw new Error('The connection has ended. Connect again in Settings');
    if (j.error) throw new Error(j.error);
    return j;
  } catch (e) { throw e.name === 'AbortError' ? new Error('Google took too long') : e instanceof TypeError ? new Error('Could not reach Google') : e; }
  finally { clearTimeout(t); }
}
function say(m) { SYNC.msg = m; const e = $('#sync'); if (e) e.textContent = m; }
async function sync(loud) {
  if (!LINK || SYNC.busy) return;
  if (!navigator.onLine) { say('Offline. Everything already fetched is here.'); return; }
  SYNC.busy = true;
  try {
    say('Checking Gmail…');
    if (!SYNC.merged) { merge((await ask({do: 'load'})).state); SYNC.merged = true; }
    await sendOut();
    const ids = (await ask({do: 'ids'})).ids || [], live = new Set(ids);
    // Taken out of the Gmail folder before being opened: drop it. An empty answer is treated as a fault.
    if (ids.length) for (const a of [...ARTS.values()]) if (!live.has(a.id) && !S.a[a.id]) { ARTS.delete(a.id); await db('arts', 'readwrite', s => s.delete(a.id)); }
    const want = ids.filter(id => { const a = ARTS.get(id); return !a || (a.ver !== CLEAN_VER && !rec(id).hl.length); }).reverse();
    for (let i = 0; i < want.length; i += 4) {
      say(`Fetching ${Math.min(i + 4, want.length)} of ${want.length}…`);
      const got = (await ask({do: 'get', ids: want.slice(i, i + 4)}, 90000)).items || [];
      for (const m of got) { const a = make(m); await db('arts', 'readwrite', s => s.put(a)); ARTS.set(a.id, a); }
      if (VIEW !== 'read' && VIEW !== 'done') route(true);
    }
    SYNC.at = Date.now(); say('Up to date at ' + new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}));
    if (want.length && VIEW !== 'read' && VIEW !== 'done') route(true);
    pictures();
  } catch (e) { say(e.message + '.'); if (loud) toast(e.message + '.'); }
  finally { SYNC.busy = false; }
}
function make(m) {
  const c = cleanMail(m), f = /^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(m.from) || [0, m.from, m.from];
  return Object.assign({id: m.id, subject: m.subject || 'Untitled', from: (f[1] || f[2]).trim(), date: m.date, ver: CLEAN_VER}, c);
}
// Load the pictures for the next few pieces so they are there on the train.
function pictures() {
  waiting().slice(0, 8).forEach(a => (a.html.match(/<img[^>]+src="[^"]+"/g) || []).forEach(t => { const i = new Image(); i.src = /src="([^"]+)"/.exec(t)[1].replace(/&amp;/g, '&'); }));
}
function merge(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { return; }
  for (const id in (o && o.a) || {}) if (!S.a[id] || (o.a[id].u || 0) > (S.a[id].u || 0)) S.a[id] = o.a[id];
  put('darllen', S);
}
let cloudT;
function cloudSoon() { S.dirty = 1; clearTimeout(cloudT); cloudT = setTimeout(cloud, 8000); }
async function cloud() {
  if (!LINK || !S.dirty || !SYNC.merged || !navigator.onLine) return;
  // plain letters only, so Google's size limit per piece is never passed
  const s = JSON.stringify({a: S.a}).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  S.dirty = 0;
  try { await ask({do: 'save', state: s}); } catch (e) { S.dirty = 1; }
  put('darllen', S);
}
async function sendOut() {
  while (OUT.length) {
    const n = OUT[0]; await ask(Object.assign({do: 'note'}, n));
    OUT = get('darllen-out', []).filter(x => x.nid !== n.nid); put('darllen-out', OUT);
    if (S.a[n.id]) edit(n.id, {sent: Date.now()});
    if (VIEW === 'done' && A && A.id === n.id && $('#sm')) { $('#sm').textContent = 'Sent to your Gmail.'; $('[data-do=send]').textContent = 'Email it again'; }
  }
}

/* ---------- lists ---------- */
const waiting = () => [...ARTS.values()].filter(a => rec(a.id).s === 'w').sort((x, y) => x.date - y.date);
const isOpen = a => { const r = rec(a.id); return r.at && r.p > .02; };
function item(a, lead) {
  const r = rec(a.id), left = r.s === 'w' && r.p > .02 ? Math.max(1, Math.round(mins(a) * (1 - r.p))) + ' min left' : a.teaser ? 'Introduction only' : mins(a) + ' min';
  const btn = r.s === 'w' ? ['skip', 'Skip'] : ['back', 'Put back'];
  return `<article class="item${lead ? ' lead' : ''}"><div class="meta"><b>${esc(a.from)}</b> · ${day(a.date)}</div>
    <a class="t serif" href="#/read/${a.id}">${esc(a.subject)}</a>${lead && a.sub ? `<p class="sub">${esc(a.sub)}</p>` : ''}
    <div class="f"><span class="meta">${left}${r.bm ? ' · Bookmarked' : ''}${r.hl.length || r.note ? ' · Notes' : ''}</span>
    <button data-do="${btn[0]}" data-id="${a.id}" aria-label="${btn[1]}: ${esc(a.subject)}">${btn[1]}</button></div></article>`;
}
let VIEW = '', FIND = {q: '', from: '', tab: 'f'};
function today() {
  const w = waiting(), open = w.filter(isOpen).sort((x, y) => rec(y.id).at - rec(x.id).at).slice(0, 2), rest = w.filter(a => !open.includes(a)).slice(0, 5);
  const week = Date.now() - 7 * 864e5, n = Object.values(S.a).filter(r => r.s === 'f' && r.done > week).length;
  app.innerHTML = `<div class="scroll"><div class="col"><header class="top"><h1>Darllen</h1><div class="r"><span>${new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}</span></div></header>
    ${open.map(a => { const r = rec(a.id); return `<a class="go" href="#/read/${a.id}"><span class="meta"><span>Carry on reading</span><span>${Math.max(1, Math.round(mins(a) * (1 - r.p)))} min left</span></span><span class="serif">${esc(a.subject)}</span><span class="track"><i style="width:${Math.round(r.p * 100)}%"></i></span></a>`; }).join('')}
    <div class="list">${rest.map((a, i) => item(a, i === 0)).join('') || (open.length ? '' : `<p class="empty">${SYNC.busy ? 'Fetching your reading. This takes a minute or two the first time.' : 'Nothing waiting. Move an email into your * Reading folder in Gmail and it will appear here.'}</p>`)}</div>
    <footer class="stack">${n ? `<p class="meta">You have finished ${n} ${n === 1 ? 'piece' : 'pieces'} in the past week.</p>` : ''}<div class="top"><span class="meta" id="sync">${esc(SYNC.msg)}</span><button data-do="settings">Settings</button></div></footer></div></div>`;
}
function finder(names) {
  return `<div class="find"><input class="field" type="search" id="q" placeholder="Search" aria-label="Search" value="${esc(FIND.q)}">
    <select id="from" aria-label="Newsletter"><option value="">All</option>${names.map(n => `<option${n === FIND.from ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
}
function hits(list) {
  const q = FIND.q.trim().toLowerCase();
  return list.filter(a => (!FIND.from || a.from === FIND.from) && (!q || (a.subject + ' ' + a.from + ' ' + a.author + ' ' + a.html.replace(/<[^>]+>/g, ' ') + ' ' + rec(a.id).note + ' ' + rec(a.id).hl.map(h => h.n).join(' ')).toLowerCase().includes(q)));
}
const fill = list => { $('#list').innerHTML = list.map(a => item(a)).join('') || '<p class="empty">Nothing here.</p>'; };
function lists(kind) {
  const all = [...ARTS.values()], w = waiting();
  const pick = () => kind === 'waiting' ? waiting() : all.filter(a => { const r = rec(a.id); return FIND.tab === 'b' ? r.bm : FIND.tab === 'n' ? r.hl.length || r.note : r.s === FIND.tab; }).sort((x, y) => (rec(y.id).done || rec(y.id).u) - (rec(x.id).done || rec(x.id).u));
  app.innerHTML = `<div class="scroll"><div class="col"><header class="top"><h1>${kind === 'waiting' ? 'All waiting' : 'Finished'}</h1></header>
    ${kind === 'waiting' ? `<p class="meta">${w.length ? `${w.length} waiting, oldest first, from ${day(w[0].date)}` : ''}</p>` : `<div class="seg">${[['f', 'Finished'], ['n', 'With notes'], ['b', 'Bookmarked'], ['k', 'Skipped']].map(([k, t]) => `<button data-do="tab" data-k="${k}" aria-pressed="${FIND.tab === k}">${t}</button>`).join('')}</div>`}
    ${finder([...new Set(all.map(a => a.from))].sort())}<div class="list" id="list"></div></div></div>`;
  fill(hits(pick()));
  $('#q').oninput = e => { FIND.q = e.target.value; fill(hits(pick())); };
  $('#from').onchange = e => { FIND.from = e.target.value; fill(hits(pick())); };
}

/* ---------- reading ---------- */
let A = null, SEL = null;
const art = () => $('.art'), scr = () => $('.scroll');
const parts = () => [...art().children].filter(e => !e.classList.contains('nt'));
function read(id) {
  A = ARTS.get(id); if (!A) { location.replace('#/'); return; }
  const r = rec(id);
  document.body.classList.add('reading');
  app.innerHTML = `<div class="rtop"><button data-do="home">Today</button><div><button class="s" data-do="size" data-n="-2" aria-label="Smaller text">A</button><button class="l" data-do="size" data-n="2" aria-label="Larger text">A</button><button data-do="dark" id="dk"></button></div></div>
    <div class="prog"><i></i></div><div class="scroll"><div class="col"><div class="meta">${esc(A.from)} · ${day(A.date)} · ${mins(A)} min${A.author && A.author !== A.from ? `<br>${esc(A.author)}` : ''}</div>
    <h1 class="serif">${esc(A.subject)}</h1>
    ${A.teaser ? `<div class="tip"><span>This email only introduces the article. The full piece is on their website.</span><a class="big" href="${esc(A.href)}" target="_blank" rel="noopener noreferrer">Open the full article</a></div>` : ''}
    <div class="art">${A.html}</div>
    ${A.preview ? `<div class="tip"><span>The email stops here. The rest is for paying subscribers.</span></div>` : ''}
    ${A.href && !A.teaser ? `<a class="plain" href="${esc(A.href)}" target="_blank" rel="noopener noreferrer">See the original online</a>` : ''}</div></div><div class="rbar"></div>`;
  marks(); bar(); darkLabel();
  const s = scr(), p = parts();
  if (r.p > .02 && p[r.b]) { const go = () => { s.scrollTop = p[r.b].offsetTop - s.offsetTop - 12 + (r.o || 0) * p[r.b].offsetHeight; }; go(); document.fonts.ready.then(() => { if (!s.dataset.moved) go(); }); }
  s.addEventListener('scroll', onScroll, {passive: true}); s.addEventListener('touchstart', () => { s.dataset.moved = 1; }, {passive: true});
  showProg(r.p);
}
const darkLabel = () => { const b = $('#dk'); if (b) b.textContent = document.documentElement.hasAttribute('data-dark') ? 'Light' : 'Dark'; };
const showProg = p => { const i = $('.prog i'); if (i) i.style.width = Math.round(p * 100) + '%'; };
let scrollT;
function onScroll() {
  const s = scr(), a = art(); if (!a) return;
  const top = a.offsetTop - s.offsetTop, room = Math.max(1, top + a.offsetHeight - s.clientHeight), p = Math.min(1, Math.max(0, s.scrollTop / room));
  showProg(p); clearTimeout(scrollT); scrollT = setTimeout(() => keep(p), 400);
}
function firstVisible() { const s = scr(), y = s.scrollTop + s.offsetTop + 12, p = parts(); const i = p.findIndex(e => e.offsetTop + e.offsetHeight > y); return i < 0 ? p.length - 1 : i; }
function keep(p) {
  if (!A || !art() || rec(A.id).s !== 'w') return;
  const b = firstVisible(), e = parts()[b], s = scr(); if (!e) return;
  edit(A.id, {p: Math.round(p * 1000) / 1000, b, o: Math.max(0, Math.round((s.scrollTop + s.offsetTop + 12 - e.offsetTop) / e.offsetHeight * 100) / 100), at: Date.now()});
}
function bar() {
  const b = $('.rbar'); if (!b) return;
  b.innerHTML = '<div>' + (SEL ? '<button data-do="hl">Highlight</button><button data-do="hln" class="fill">Highlight and note</button>'
    : TALK ? `<button data-do="tprev" aria-label="Back a paragraph">Back</button><button data-do="tpause" class="fill">${TALK.on ? 'Pause' : 'Play'}</button><button data-do="tnext" aria-label="On a paragraph">Next</button><button data-do="trate">${CFG.rate || 1}×</button><button data-do="tstop">Stop</button>`
    : `<button data-do="listen">Listen</button><button data-do="bm" aria-pressed="${!!rec(A.id).bm}">${rec(A.id).bm ? 'Saved' : 'Bookmark'}</button><button data-do="done" class="fill">Done</button>`) + '</div>';
}

/* highlights: stored as positions in the text plus the words themselves */
const walker = () => document.createTreeWalker(art(), NodeFilter.SHOW_TEXT, n => n.parentElement.closest('.nt') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
function plain() { const w = walker(); let s = ''; while (w.nextNode()) s += w.currentNode.data; return s; }
function offset(node, off) {
  const r = document.createRange(); r.setStart(art(), 0); r.setEnd(node, off);
  const f = r.cloneContents(); f.querySelectorAll('.nt').forEach(e => e.remove()); return f.textContent.length;
}
document.addEventListener('selectionchange', () => {
  clearTimeout(document.selT); document.selT = setTimeout(() => {
    if (VIEW !== 'read' || !art() || sheet.open) return;
    const g = getSelection(); let n = null;
    if (g.rangeCount && !g.isCollapsed && art().contains(g.anchorNode) && art().contains(g.focusNode)) {
      const r = g.getRangeAt(0), s = offset(r.startContainer, r.startOffset), e = offset(r.endContainer, r.endOffset);
      if (e - s > 1) n = {s, e};
    }
    if (!!n !== !!SEL) { SEL = n; bar(); } else SEL = n;
  }, 200);
});
function addHl(note) {
  if (!SEL) return;
  let {s, e} = SEL; const hl = rec(A.id).hl.slice(), hit = hl.filter(h => h.s < e && h.e > s);
  hit.forEach(h => { s = Math.min(s, h.s); e = Math.max(e, h.e); });
  const h = {i: Date.now().toString(36), s, e, q: quote(s, e), n: hit.map(x => x.n).filter(Boolean).join('\n')};
  edit(A.id, {hl: hl.filter(x => !hit.includes(x)).concat(h).sort((x, y) => x.s - y.s), at: Date.now()});
  SEL = null; getSelection().removeAllRanges(); marks(); bar();
  if (note) noteSheet(h.i);
}
function quote(s, e) {           // the words, with a space where one paragraph meets the next
  const w = walker(); let at = 0, out = '', last = null;
  while (w.nextNode()) {
    const n = w.currentNode, a = Math.max(0, s - at), b = Math.min(n.length, e - at);
    if (b > a) { const k = n.parentElement.closest('p,li,h2,h3,figcaption,pre,td,th'); if (last && k !== last) out += ' '; last = k; out += n.data.slice(a, b); }
    at += n.length;
  }
  return out.replace(/\s+/g, ' ').trim();
}
function marks() {
  const a = art(); a.querySelectorAll('.nt').forEach(e => e.remove());
  a.querySelectorAll('mark').forEach(m => m.replaceWith(...m.childNodes)); a.normalize();
  const all = plain();
  rec(A.id).hl.forEach(h => {
    let {s, e} = h;
    if (quote(s, e) !== h.q) { const at = all.indexOf(h.q); if (at < 0) return; s = at; e = at + h.q.length; }
    const w = walker(), todo = []; let at = 0;
    while (w.nextNode()) { const n = w.currentNode, x = Math.max(0, s - at), y = Math.min(n.length, e - at); if (y > x) todo.push([n, x, y]); at += n.length; }
    let end = null;
    todo.forEach(([n, x, y]) => { if (y < n.length) n.splitText(y); if (x) n = n.splitText(x); if (!n.data.trim()) return; const m = document.createElement('mark'); m.dataset.do = 'note'; m.dataset.i = h.i; n.replaceWith(m); m.append(n); end = m; });
    if (end && h.n) { let b = end; while (b.parentElement !== a) b = b.parentElement; const d = document.createElement('div'); d.className = 'nt'; d.innerHTML = `<b>Your note:</b> ${esc(h.n)}`; b.after(d); }
  });
}
function noteSheet(i) {
  const h = rec(A.id).hl.find(x => x.i === i); if (!h) return;
  open(`<h2>Your note</h2><p class="serif">${esc(h.q.length > 180 ? h.q.slice(0, 180) + '…' : h.q)}</p><textarea id="nx" aria-label="Your note" placeholder="Type or speak">${esc(h.n)}</textarea>${mic('nx', A.id + ':' + i)}
    <button class="big" data-do="nsave" data-i="${i}">Save</button><button class="plain" data-do="ndel" data-i="${i}">Remove highlight</button>`);
}

/* ---------- listen ---------- */
let TALK = null;
const voices = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => /^en/i.test(v.lang)).sort((a, b) => /GB/.test(b.lang) - /GB/.test(a.lang));
function speak(i) {
  const p = parts(); speechSynthesis.cancel();
  p.forEach(e => e.classList.remove('say'));
  while (i < p.length && (p[i].tagName === 'FIGURE' || !p[i].textContent.trim())) i++;
  if (i >= p.length) { stopTalk(); toast('That is the end.'); return; }
  const me = TALK = {i, on: true}, e = p[i]; e.classList.add('say'); bar();
  const s = scr(), y = e.offsetTop - s.offsetTop; if (y < s.scrollTop || y > s.scrollTop + s.clientHeight * .6) s.scrollTo({top: y - 40, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  const bits = (e.innerText || e.textContent).replace(/[¹²³⁰⁴-⁹]+/g, '').replace(/\s+/g, ' ').match(/.{1,220}(?:[.!?…]["”’)]*\s|$)|.{1,220}(?:\s|$)|.{1,220}/g) || [], v = voices().find(x => x.voiceURI === CFG.voice) || voices()[0];
  const next = n => {
    if (TALK !== me || !me.on) return;
    if (n >= bits.length) { speak(i + 1); return; }
    const u = new SpeechSynthesisUtterance(bits[n]); me.u = u; if (v) u.voice = v; u.lang = v ? v.lang : 'en-GB'; u.rate = CFG.rate || 1;
    u.onend = () => next(n + 1); u.onerror = ev => { if (TALK === me && !/interrupted|canceled/.test(ev.error)) { me.on = false; bar(); toast('The phone stopped reading. Tap Play to carry on.'); } };
    speechSynthesis.speak(u);
  };
  next(0); awake(true);
}
function stopTalk() { if (!TALK) return; TALK = null; speechSynthesis.cancel(); awake(false); if (art()) { parts().forEach(e => e.classList.remove('say')); bar(); } }
let LOCK = null;
async function awake(on) { try { if (on && !LOCK) LOCK = await navigator.wakeLock.request('screen'); else if (!on && LOCK) { LOCK.release(); LOCK = null; } } catch (e) {} }

/* ---------- finishing and notes ---------- */
function done(id) {
  A = ARTS.get(id); if (!A) { location.replace('#/'); return; }
  const r = rec(id), next = waiting().filter(a => a.id !== id)[0], queued = OUT.some(o => o.id === id);
  app.innerHTML = `<div class="scroll"><div class="col"><div class="stack"><div class="top"><span class="lab" style="color:var(--blue)">${r.s === 'f' ? 'Finished' : 'Your notes'}</span>${r.s === 'f' ? `<button data-do="undone">Not finished</button>` : ''}</div>
    <h1 class="serif" style="font-size:27px;line-height:1.2;font-weight:600">${esc(A.subject)}</h1><div class="meta">${esc(A.from)} · ${day(A.date)}</div></div>
    <div class="stack"><label class="lab" for="dn">What did you take from it?</label><textarea id="dn" rows="5" placeholder="Speak or type. You can edit it before it is sent.">${esc(r.note)}</textarea>${mic('dn', id)}</div>
    <div class="stack"><button class="big" data-do="send">${queued ? 'Update the waiting email' : r.sent ? 'Email it again' : 'Email this to me'}</button><p class="msg" id="sm" role="status">${queued ? 'Waiting for a connection, then it will send.' : r.sent ? 'Sent to your Gmail on ' + day(r.sent) + '.' : ''}</p>
</div>
    ${r.hl.length ? `<div class="box"><div class="lab">Also in the email</div>${r.hl.map(h => `<div><div class="q serif"><span>${esc(h.q)}</span></div>${h.n ? `<div class="n">${esc(h.n)}</div>` : ''}</div>`).join('')}</div>` : ''}
    ${next ? `<div class="item lead"><div class="meta">Next, oldest first · ${mins(next)} min</div><a class="t serif" style="font-size:21px;line-height:1.3" href="#/read/${next.id}">${esc(next.subject)}</a></div>` : ''}<a class="plain" href="#/">Back to Today</a></div></div>`;
  const t = $('#dn'); grow(t); t.oninput = () => { edit(id, {note: t.value}); grow(t); };
  audioLeft(id);
}
const grow = t => { t.style.height = 'auto'; t.style.height = Math.max(104, t.scrollHeight + 2) + 'px'; };
async function send() {
  const id = A.id, r = rec(id), p = s => esc(s).replace(/\n/g, '<br>'), msg = $('#sm');
  if (REC || BUSY) { msg.textContent = 'Finish the recording first.'; return; }
  if (!r.note.trim() && !r.hl.length) { msg.textContent = 'Nothing to send yet. Speak or type a note first.'; return; }
  const src = `${A.subject}. ${A.from}${A.author && A.author !== A.from ? ', ' + A.author : ''}, ${new Date(A.date).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}`;
  const mail = 'https://mail.google.com/mail/u/0/#all/' + id;
  const html = `<div style="font-family:Georgia,serif;font-size:17px;line-height:1.55;max-width:620px">${r.note.trim() ? `<p>${p(r.note.trim())}</p>` : ''}${r.hl.length ? `<h3 style="font-size:17px;margin:24px 0 8px">Highlights</h3>` + r.hl.map(h => `<p style="margin:0 0 6px"><span style="background:#F4E38A">${esc(h.q)}</span></p>${h.n ? `<p style="margin:0 0 16px">${p(h.n)}</p>` : ''}`).join('') : ''}
    <p style="font-size:14px;color:#526070;margin-top:24px">${esc(src)}<br>${A.href ? `<a href="${esc(A.href)}">Read it online</a> · ` : ''}<a href="${mail}">Open the email</a></p></div>`;
  const text = [r.note.trim(), ...r.hl.map(h => `“${h.q}”${h.n ? '\n' + h.n : ''}`), src, A.href || mail].filter(Boolean).join('\n\n');
  OUT = OUT.filter(o => o.id !== id).concat({nid: id + '-' + Date.now(), id, subject: 'Reading notes: ' + A.subject, html, text}); if (!put('darllen-out', OUT)) return;
  const b = $('[data-do=send]'); b.disabled = true; msg.textContent = 'Sending…';
  try { if (!navigator.onLine) throw new Error('No connection'); await sendOut(); if ($('#sm') === msg) { msg.textContent = 'Sent to your Gmail.'; b.textContent = 'Email it again'; } }
  catch (e) { if ($('#sm') === msg) { msg.textContent = e.message + '. It is saved and will send when you are back online.'; b.textContent = 'Update the waiting email'; } }
  b.disabled = false;
}

/* ---------- speaking a note: recorded here, written out by Groq (as in Cymraeg) ---------- */
let REC = null, BUSY = 0;
const groq = () => get('darllen-groq', '');
const mic = (box, key) => `<button class="line" data-do="mic" data-box="${box}" data-key="${esc(key)}">Speak your note</button><p class="msg" id="mm" role="status"></p>`;
const mm = t => { const e = $('#mm'); if (e) e.textContent = t; };
async function micTap(b) {
  if (REC) { REC.rec && REC.rec.state !== 'inactive' ? REC.rec.stop() : REC.end(); return; }
  const key = b.dataset.key, box = b.dataset.box, held = await db('audio', 'readonly', s => s.get(key));
  if (held) { hear(key, box); return; }
  if (!groq()) { keySheet(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { mm('This phone cannot record here. Use the mic on the keyboard.'); return; }
  stopTalk();
  const r = REC = {t: 0, end() { clearInterval(r.tick); if (r.stream) r.stream.getTracks().forEach(x => x.stop()); if (REC === r) REC = null; awake(false); b.classList.remove('on'); b.textContent = 'Speak your note'; }}, bits = [];
  try {
    r.stream = await navigator.mediaDevices.getUserMedia({audio: true});
    if (REC !== r) { r.end(); return; }
    r.rec = new MediaRecorder(r.stream); r.rec.ondataavailable = e => { if (e.data && e.data.size) bits.push(e.data); };
    r.rec.onstop = async () => {
      r.end(); const bl = new Blob(bits, {type: r.rec.mimeType || 'audio/mp4'});
      if (bl.size < 1000) { mm('Nothing was recorded. Try again.'); return; }
      const buf = await bl.arrayBuffer(); await db('audio', 'readwrite', s => s.put({type: bl.type, buf}, key)); hear(key, box);
    };
    r.rec.start();
  } catch (e) { r.end(); mm(e && e.name === 'NotAllowedError' ? 'The microphone is not allowed. Say yes when the phone asks, or check Settings.' : 'Could not start recording. Use the mic on the keyboard.'); return; }
  awake(true); b.classList.add('on'); mm('');
  const show = () => { b.textContent = `Stop recording (${Math.floor(r.t / 60)}:${String(r.t % 60).padStart(2, '0')})`; }; show();
  r.tick = setInterval(() => { r.t++; show(); if (r.t >= 600) r.rec.stop(); }, 1000);
}
async function audioLeft(key) { if (await db('audio', 'readonly', s => s.get(key))) { const b = $('[data-do=mic]'); if (b && b.dataset.key === key && !REC && !BUSY) { b.textContent = 'Write out my recording'; mm('You have a recording that has not been written out yet.'); } } }
async function hear(key, box) {
  if (BUSY) return;
  const a = await db('audio', 'readonly', s => s.get(key)); if (!a) return;
  if (!groq()) { keySheet(); return; }
  const kept = t => { mm(t + ' Your recording is safe on this phone.'); const b = $('[data-do=mic]'); if (b) b.textContent = 'Write out my recording'; };
  if (!navigator.onLine) { kept('No connection.'); return; }
  BUSY++; mm('Writing it out…');
  const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
  try {
    const f = new FormData(); f.append('file', new Blob([a.buf], {type: a.type}), /webm/.test(a.type) ? 'a.webm' : /ogg/.test(a.type) ? 'a.ogg' : 'a.m4a');
    f.append('model', 'whisper-large-v3'); f.append('language', 'en'); f.append('temperature', '0');
    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {method: 'POST', headers: {Authorization: 'Bearer ' + groq()}, body: f, signal: c.signal});
    if (r.status === 401) { localStorage.removeItem('darllen-groq'); kept('The dictation key was refused.'); return; }
    if (r.status === 429) { kept('The free limit is used up for now.'); return; }
    if (!r.ok) throw new Error(r.status);
    const said = String((await r.json()).text || '').trim();
    if (said) {          // saved to the article first, so it is kept even if he has moved to another page
      const [id, i] = key.split(':'), add = o => (o && o.trim() ? o.trim() + '\n\n' : '') + said, e = document.getElementById(box), here = e && $(`[data-do=mic][data-key="${key}"]`);
      if (here) { e.value = add(e.value); grow(e); }
      if (i) edit(id, {hl: rec(id).hl.map(h => h.i === i ? Object.assign({}, h, {n: here ? e.value : add(h.n)}) : h)}); else edit(id, {note: here ? e.value : add(rec(id).note)});
      if (!here && i && VIEW === 'read' && A.id === id) marks();
    }
    await db('audio', 'readwrite', s => s.delete(key));
    const b = $('[data-do=mic]'); if (b) b.textContent = said ? 'Add more by voice' : 'Speak your note'; mm(said ? '' : 'No words were heard. Try again.');
  } catch (e) { kept('Could not write that out.'); }
  finally { clearTimeout(t); BUSY--; }
}
function keySheet() {
  open(`<h2>Set up voice notes</h2><p>Darllen uses the same free service as Cymraeg to turn your voice into text. You can use the same key, or make a new one:</p>
    <ol><li>Open <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> and sign in.</li><li>Tap Create API Key, name it Darllen and copy it.</li><li>Paste it here.</li></ol>
    <p>Your recordings go to Groq to be written out. Or skip this and use the mic on the phone's keyboard.</p>
    <input class="field" id="gk" placeholder="gsk_…" aria-label="Key" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="big" data-do="gsave">Save</button><button class="plain" data-do="close">Not now</button>`);
}

/* ---------- connect and settings ---------- */
function connect(step) {
  $('#tabs').hidden = true; document.body.classList.remove('reading');
  app.innerHTML = `<div class="scroll"><div class="col"><header class="top"><h1>Darllen</h1></header><h2 class="serif" style="font-size:27px;line-height:1.2">${step ? 'Check your email' : 'Connect to your Gmail'}</h2>
    ${step ? `<p>An 8-digit code is on its way to your Gmail. Type it here.</p><input class="field" id="cc" inputmode="numeric" autocomplete="one-time-code" aria-label="Code"><button class="big" data-do="confirm">Connect</button><button class="plain" data-do="restart">Start again</button>`
    : `<p>First, set up the Gmail link on your laptop. <a href="setup.html">Follow the steps</a>.</p><p>Then paste the address it gives you here.</p><input class="field" id="cu" type="url" placeholder="https://script.google.com/…/exec" aria-label="Address" autocapitalize="off" autocorrect="off"><button class="big" data-do="pair">Send me a code</button>`}
    <p class="msg" id="cm" role="status"></p></div></div>`;
}
let PAIR = get('darllen-pair', '');
function settings() {
  const v = voices();
  open(`<h2>Settings</h2><div class="set"><label for="sth">Appearance</label><select id="sth">${[['auto', 'Match the phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, t]) => `<option value="${k}"${(CFG.theme || 'auto') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="set"><label for="svo">Reading voice</label><select id="svo">${v.map(x => `<option value="${esc(x.voiceURI)}"${x.voiceURI === CFG.voice ? ' selected' : ''}>${esc(x.name)} (${esc(x.lang)})</option>`).join('') || '<option>The phone\'s own voice</option>'}</select></div>
    <div class="set"><span>Voice notes</span><button data-do="gkey">${groq() ? 'Change key' : 'Set up'}</button></div>
    <div class="set"><span>Gmail<br><span class="meta">${esc(SYNC.msg || 'Connected')}</span></span><button data-do="check">Check now</button></div>
    <div class="set"><span>Disconnect this phone<br><span class="meta">Your notes stay saved in your Google account</span></span><button data-do="off">Disconnect</button></div>
    <button class="big" data-do="close">Close</button>`);
  $('#sth').onchange = e => setCfg({theme: e.target.value}); $('#svo').onchange = e => setCfg({voice: e.target.value});
}
function open(h) { sheet.innerHTML = `<div class="col">${h}</div>`; if (!sheet.open) sheet.showModal(); }
sheet.addEventListener('close', () => { if (REC && $('#nx')) { REC.rec && REC.rec.state !== 'inactive' && REC.rec.stop(); } sheet.innerHTML = ''; });
sheet.addEventListener('click', e => { if (e.target === sheet) saveNote(), sheet.close(); });
function saveNote() { const b = $('#sheet [data-do=nsave]'), t = $('#nx'); if (b && t && A) { edit(A.id, {hl: rec(A.id).hl.map(h => h.i === b.dataset.i ? Object.assign({}, h, {n: t.value.trim()}) : h)}); marks(); } }

/* ---------- taps ---------- */
const DO = {
  home: () => { location.hash = '#/'; },
  skip: b => { const id = b.dataset.id; edit(id, {s: 'k', done: Date.now()}); route(true); toast('Skipped', 'Undo', () => { edit(id, {s: 'w'}); route(true); }); },
  back: b => { edit(b.dataset.id, {s: 'w', p: 0, b: 0, o: 0}); route(true); toast('Back in your waiting list'); },
  undone: () => { edit(A.id, {s: 'w'}); location.hash = '#/read/' + A.id; },
  tab: b => { FIND.tab = b.dataset.k; route(); },
  size: b => { const at = firstVisible(); setCfg({size: Math.min(29, Math.max(15, (CFG.size || 19) + Number(b.dataset.n)))}); const e = parts()[at]; if (e) scr().scrollTop = e.offsetTop - scr().offsetTop - 12; },
  dark: () => { setCfg({theme: document.documentElement.hasAttribute('data-dark') ? 'light' : 'dark'}); darkLabel(); },
  bm: () => { const on = !rec(A.id).bm; edit(A.id, {bm: on ? 1 : 0}); bar(); toast(on ? 'Bookmarked. Find it under Finished.' : 'Bookmark removed'); },
  done: () => { clearTimeout(scrollT); edit(A.id, {s: 'f', p: 1, done: Date.now(), at: Date.now()}); location.hash = '#/done/' + A.id; },
  hl: () => addHl(false), hln: () => addHl(true), note: b => { if (getSelection().isCollapsed) noteSheet(b.dataset.i); },
  nsave: () => { if (REC || BUSY) { mm('Finish the recording first.'); return; } saveNote(); sheet.close(); },
  ndel: b => { edit(A.id, {hl: rec(A.id).hl.filter(h => h.i !== b.dataset.i)}); sheet.innerHTML = ''; sheet.close(); marks(); },
  listen: () => { if (!window.speechSynthesis) { toast('This phone cannot read aloud here.'); return; } speak(firstVisible()); },
  tpause: () => { if (TALK.on) { TALK.on = false; speechSynthesis.cancel(); awake(false); bar(); } else speak(TALK.i); },
  tnext: () => speak(TALK.i + 1),
  tprev: () => { let i = TALK.i - 1; const p = parts(); while (i > 0 && (p[i].tagName === 'FIGURE' || !p[i].textContent.trim())) i--; speak(Math.max(0, i)); },
  trate: () => { const r = [1, 1.15, 1.3, 1.5, .85], on = TALK.on; setCfg({rate: r[(r.indexOf(CFG.rate || 1) + 1) % r.length]}); if (on) speak(TALK.i); else bar(); },
  tstop: stopTalk, send, mic: micTap, settings, close: () => sheet.close(), gkey: keySheet,
  gsave: () => { const k = $('#gk').value.trim(); if (!/^gsk_\w{20,}$/.test(k)) { toast('That does not look like a Groq key. It starts gsk_'); return; } put('darllen-groq', k); sheet.close(); toast('Saved. You can speak your notes now.'); },
  check: () => { sheet.close(); sync(true); },
  off: () => { if (!confirm('Disconnect this phone from Gmail? You would need to connect again with a new code.')) return; LINK = null; localStorage.removeItem('darllen-link'); sheet.close(); route(); },
  restart: () => { PAIR = ''; put('darllen-pair', ''); connect(0); },
  pair: async b => {
    const u = $('#cu').value.trim(), m = $('#cm');
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) { m.textContent = 'The address should start with https://script.google.com and end with /exec.'; return; }
    b.disabled = true; m.textContent = 'Asking Google…';
    try { await ask({do: 'pair', url: u}); PAIR = u; put('darllen-pair', u); connect(1); } catch (e) { m.textContent = e.message + '.'; b.disabled = false; }
  },
  confirm: async b => {
    const m = $('#cm'); b.disabled = true; m.textContent = 'Checking…';
    try { const r = await ask({do: 'confirm', code: $('#cc').value, url: PAIR}); LINK = {url: PAIR, key: r.key}; put('darllen-link', LINK); put('darllen-pair', ''); PAIR = ''; SYNC.merged = false; const go = sync(); route(); await go; route(true); }
    catch (e) { m.textContent = e.message; b.disabled = false; }
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && DO[b.dataset.do]) { if (b.tagName === 'MARK' && e.target.closest('a')) return; DO[b.dataset.do](b); } });
document.addEventListener('pointerdown', e => { if (e.target.closest('[data-do=hl],[data-do=hln]')) e.preventDefault(); });

/* ---------- moving between screens ---------- */
function route(same) {
  if (!LINK) { VIEW = 'connect'; connect(PAIR ? 1 : 0); return; }
  const h = location.hash.slice(2).split('/'), keepAt = same && scr() ? scr().scrollTop : 0;
  if (!same) { stopTalk(); SEL = null; if (REC && REC.rec && REC.rec.state !== 'inactive') REC.rec.stop(); if (sheet.open) sheet.close(); }
  VIEW = h[0] === 'read' ? 'read' : h[0] === 'done' ? 'done' : h[0] === 'waiting' || h[0] === 'finished' ? h[0] : 'today';
  document.body.classList.toggle('reading', VIEW === 'read');
  $('#tabs').hidden = VIEW === 'read' || VIEW === 'done';
  document.querySelectorAll('#tabs a').forEach((a, i) => { if (['today', 'waiting', 'finished'][i] === VIEW) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (VIEW === 'read') read(h[1]); else if (VIEW === 'done') done(h[1]); else if (VIEW === 'today') today(); else lists(VIEW);
  if (same && scr()) scr().scrollTop = keepAt;
}
addEventListener('hashchange', () => { FIND.q = ''; route(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cloud(); return; }
  if (LINK && Date.now() - (SYNC.at || 0) > 10 * 60000) sync(); else if (LINK && OUT.length && navigator.onLine) sendOut().catch(() => {});
});
addEventListener('online', () => sync());
// A picture that cannot load (no signal) should not leave a gap.
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.closest('.art')) { const f = t.closest('figure'); (f && !f.querySelector('figcaption') ? f : t).style.display = 'none'; } }, true);
look();
db('arts', 'readonly', s => s.getAll()).then(all => { all.forEach(a => ARTS.set(a.id, a)); }).catch(() => {}).then(() => { route(); sync(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

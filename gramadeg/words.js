'use strict';
/* =====================================================================
   Gramadeg · Words — spaced-repetition vocab (replaces Anki)
   ---------------------------------------------------------------------
   Base word list: vocab.json (built by tools/vocab_build.py from the master TSV).
   The phone is the master copy: edits (W.ed) and added words (W.add) live here and
   always win over vocab.json, so a new vocab.json only ever ADDS words.
   Scheduler: FSRS-6 (same algorithm as Anki's FSRS), with Anki-style learning steps,
   4am day rollover, fuzz, daily new/review limits and Hard<Good<Easy ordering.
   Progress: localStorage 'gramadeg-words' (+ in the GitHub backup and backup file).
   Anki history: anki-history.json (built by tools/anki_import.py), applied once.
   ===================================================================== */
const WKEY = 'gramadeg-words', ROLL_H = 4, DAY = 864e5, LEARN_AHEAD = 20 * 60e3, ANS_CAP = 60, WLOG_MAX = 30000;
const FSRS_W = [0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542];
const WDEF = {newDay: 11, maxRev: 200, ret: 0.9, rev: true, bury: true, by: '2027-05-01', steps: [1, 10], relearn: [10], w: null, maxIvl: 60};
const TYPE_LABEL = {noun:'noun', verb:'verb', adj:'adjective', adv:'adverb', prep:'preposition', conj:'conjunction', pron:'pronoun', num:'number', interj:'interjection', phrase:'phrase'};
const HOOK_NAME = {sound:'Sounds like', link:'Real link', cue:'Letter cue'};
const WFIELDS = [['en','English'],['sense','Sense (shown under the English)'],['cy','Welsh'],['type','Word class'],['g','Gender'],['pl','Plural'],
  ['n','North form'],['s','South form'],['exCy','Example (Welsh)'],['exEn','Example (English)'],['notes','Notes'],['hk','Hook type'],['hook','Memory hook'],['also','Also means (Welsh→English card)']];

P.cards = '<rect x="3.5" y="7" width="13" height="13" rx="2.5"/><path d="M8 4h10a2.5 2.5 0 0 1 2.5 2.5V16"/>';
P.undo = '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>';
P.plus = '<path d="M12 5v14M5 12h14"/>';

/* ---------------- days (4am rollover, like Anki) ---------------- */
function dnum(ms = Date.now()){ const d = new Date(ms - ROLL_H * 36e5); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
const dayAt = (ms, ref) => Math.floor((ms + new Date(ref).getTimezoneOffset() * -60e3 - ROLL_H * 36e5) / DAY);
const dIso = n => new Date(n * DAY).toISOString().slice(0, 10);
const isoD = s => Math.floor(Date.parse(s + 'T00:00:00Z') / DAY);
const dNice = n => new Date(n * DAY).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});

/* ---------------- state ---------------- */
let V = null, W = wLoad(), WR = null, WQ = '';
function wBlank(){ return {v:1, c:{}, ed:{}, add:[], log:[], day:{}, secs:{}, cfg:Object.assign({}, WDEF), extra:{}, anki:null, nextA:1, pri:[], gifd:{}, gifrate:{}, gifno:{}, gifwait:{}, gifnew:{}}; }
function wClean(d){
  const b = wBlank(); if(!d || typeof d !== 'object' || Array.isArray(d)) return b;
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if(obj(d.c)) Object.keys(d.c).forEach(k => { const x = d.c[k]; if(obj(x) && /^[A-Z]\d{4}:[fr]$/.test(k)) b.c[k] = {
    st: [0,1,2,3].includes(x.st) ? x.st : 0, due: Number.isFinite(x.due) ? x.due : null, s: Number.isFinite(x.s) ? x.s : null, d: Number.isFinite(x.d) ? x.d : null,
    step: Number.isFinite(x.step) ? x.step : 0, last: Number.isFinite(x.last) ? x.last : null, reps: x.reps|0, lapses: x.lapses|0, ivl: x.ivl|0, sus: x.sus ? 1 : 0}; });
  if(obj(d.ed)) Object.keys(d.ed).forEach(k => { if(obj(d.ed[k])) b.ed[k] = d.ed[k]; });
  if(Array.isArray(d.add)) b.add = d.add.filter(x => obj(x) && /^A\d{4}$/.test(x.id) && x.en && x.cy);
  if(Array.isArray(d.log)) b.log = d.log.filter(e => Array.isArray(e) && e.length >= 4).slice(-WLOG_MAX);
  if(obj(d.day)) b.day = d.day;
  if(obj(d.secs)) b.secs = d.secs;
  if(obj(d.cfg)) b.cfg = Object.assign({}, WDEF, d.cfg);
  if(obj(d.extra)) b.extra = d.extra;
  b.anki = d.anki || null; b.ankiAt = d.ankiAt || null; b.nextA = Math.max(1, d.nextA|0);
  if(d.gifClick) b.gifClick = 1;   // the 28 Dec 2026 tidy-up (gifAdopt) has run
  if(obj(d.gifrate)) b.gifrate = d.gifrate;   // his 👍 and 👎 on GIFs (pics.js)
  if(obj(d.gifwait)) b.gifwait = d.gifwait; if(obj(d.gifnew)) b.gifnew = d.gifnew;
  if(obj(d.gifno)) Object.keys(d.gifno).forEach(i => { if(Array.isArray(d.gifno[i])) b.gifno[i] = d.gifno[i].filter(x => Array.isArray(x) && x[0]); });   // versions he turned down
  if(obj(d.gifbad)) Object.keys(d.gifbad).forEach(i => { if(!b.gifrate[i]) b.gifrate[i] = [d.gifbad[i], -1, '', '']; });   // v78 only
  if(obj(d.gifd)) b.gifd = d.gifd;   // pictures a new GIF replaced: {id: old picture}
  if(Array.isArray(d.pri)) b.pri = d.pri.filter(x => typeof x === 'string');
  return b;
}
function wLoad(){ try{ return wClean(JSON.parse(localStorage.getItem(WKEY))); }catch(e){ return wBlank(); } }
let WSAVE_FAIL = false;
function wSave(){ try{ localStorage.setItem(WKEY, JSON.stringify(W)); WSAVE_FAIL = false; }catch(e){ if(!WSAVE_FAIL) toast('Could not save word progress on this phone'); WSAVE_FAIL = true; } }
const wSecs = d => (W.secs && W.secs[d]) || 0;
const dayRec = (n = dnum()) => W.day[n] || (W.day[n] = {n:0, r:0, ok:0});

/* ---------------- words: base + edits + added ---------------- */
let WORDS = [], BYID = {}, KEYS = [], KSET = new Set();
function wordOf(id){ return BYID[id]; }
function rebuildWords(){
  // Words added on the phone may also be in vocab.json (copied into the master list); the phone's copy wins.
  const mine = new Set(W.add.map(a => a.id)), base = ((V && V.cards) || []).filter(b => !mine.has(b.id));
  WORDS = base.concat(W.add).map(b => { const e = W.ed[b.id]; const w = Object.assign({}, b, e || {}); const own = b.id[0] === 'A' ? b.img : e && e.img; w.img = own && own !== 'none' ? own : '';   // only a picture he added himself
    w._edited = !!e; w._added = b.id[0] === 'A'; return w; });
  BYID = {}; WORDS.forEach(w => BYID[w.id] = w);
  const all = WORDS.filter(w => w.status !== 'Dropped'), pri = new Set(W.pri || []);
  const first = w => w._added || pri.has(w.id), live = all.filter(first).concat(all.filter(w => !first(w)));
  // New-card order is the list order, with words added on the phone and words marked 'learn next' first.
  // All English→Welsh cards come before any Welsh→English card, as in Anki.
  KEYS = live.map(w => w.id + ':f').concat(W.cfg.rev ? live.filter(w => w.rev).map(w => w.id + ':r') : []);
  KSET = new Set(KEYS);
}
const cs = k => W.c[k] || {st:0, due:null, s:null, d:null, step:0, last:null, reps:0, lapses:0, ivl:0};
const sib = k => k.slice(0, 5) + (k.endsWith(':f') ? ':r' : ':f');

/* ---------------- FSRS-6 ---------------- */
const fw = () => (Array.isArray(W.cfg.w) && W.cfg.w.length === 21) ? W.cfg.w : FSRS_W;
function fsrs(){
  const w = fw(), DECAY = -w[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1, ret = W.cfg.ret;
  const clS = s => Math.max(s, 0.001), clD = d => Math.min(Math.max(d, 1), 10);
  const R = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);
  const initS = g => clS(w[g - 1]);
  const initD = (g, clamp = true) => { const d = w[4] - Math.exp(w[5] * (g - 1)) + 1; return clamp ? clD(d) : d; };
  const nextD = (d, g) => clD(w[7] * initD(4, false) + (1 - w[7]) * (d + (10 - d) * (-w[6] * (g - 3)) / 9));
  const shortS = (s, g) => { let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(s, -w[19]); if(g >= 2) inc = Math.max(inc, 1); return clS(s * inc); };
  const recallS = (d, s, r, g) => s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
  const forgetS = (d, s, r) => Math.min(w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]), s / Math.exp(w[17] * w[18]));
  const nextS = (d, s, r, g) => clS(g === 1 ? forgetS(d, s, r) : recallS(d, s, r, g));
  const ivlF = s => Math.min(maxIvl(), s / FACTOR * (Math.pow(ret, 1 / DECAY) - 1));
  const ivl = s => Math.min(maxIvl(), Math.max(1, Math.round(ivlF(s))));
  return {R, initS, initD, nextD, shortS, nextS, ivl, ivlF};
}
function hash(str){ let h = 2166136261; for(let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
/* Fuzz and interval rules copied from Anki (rslib/src/scheduler/states/fuzz.rs and review.rs/learning.rs). */
// Longest gap between reviews (Anki's "maximum interval"), in days. Peter's choice: 2 months.
const MAX_IVL_CAP = 36500;
const maxIvl = () => Math.min(MAX_IVL_CAP, Math.max(7, Math.round(+(W && W.cfg && W.cfg.maxIvl) || MAX_IVL_CAP)));
// Pull in any review card scheduled further out than the limit, counting from its last review (never before today).
function wCapIvls(){
  const max = maxIvl(), t = dnum(); let n = 0;
  Object.values(W.c).forEach(c => { if(!c || c.st !== 2) return; let ch = false;
    if(c.ivl > max){ c.ivl = max; ch = true; }
    const cap = Math.max(t, (c.last != null ? dnum(c.last) : t) + max);
    if(c.due > cap){ c.due = cap; ch = true; }
    if(ch) n++; });
  if(n) wSave();
  return n;
}
const fuzzDelta = iv => iv < 2.5 ? 0 : [[2.5, 7, .15], [7, 20, .1], [20, Infinity, .05]].reduce((dl, [a, b, f]) => dl + f * Math.max(Math.min(iv, b) - a, 0), 1);
function fuzzBounds(iv, min, max = maxIvl()){
  min = Math.min(min, max); iv = Math.min(Math.max(iv, min), max);
  const dl = fuzzDelta(iv); let lo = Math.round(iv - dl), hi = Math.round(iv + dl);
  lo = Math.min(Math.max(lo, min), max); hi = Math.min(Math.max(hi, min), max);
  if(hi === lo && hi > 2 && hi < max) hi = lo + 1;
  return [lo, hi];
}
const withFuzz = (iv, min, f) => { const [lo, hi] = fuzzBounds(iv, min); return Math.floor(lo + f * (1 + hi - lo)); };
function minFuzz(iv, prev){ const r = Math.round(iv), up = fuzzBounds(iv, 1)[1]; return r > prev ? prev + 1 : prev <= up ? prev : 0; }
let FUZZ_TEST = null, REF_NOW = null;   // test hooks (comparison with Anki)
// One answer's memory state and step. Mirrors py-fsrs Scheduler.review_card, with Anki's day counting.
// Day intervals are settled afterwards in outcomes(), because Anki sets Hard, Good and Easy together.
function step1(key, c, g, now){
  const F = fsrs(), x = Object.assign({}, c), today = dnum(now);
  // Days since the last review, counted the way Anki does: both times use today's clock offset,
  // so a review just after 4am in summer time can count as the day before.
  const ref = REF_NOW || now, el = x.last != null ? dayAt(now, ref) - dayAt(x.last, ref) : null;
  const steps = (x.st === 3 ? W.cfg.relearn : W.cfg.steps).map(m => m * 60e3);
  let review = false, wait = null;
  if(x.st === 0 || x.s == null){ x.s = F.initS(g); x.d = F.initD(g); x.st = 1; x.step = 0; }
  else if(el != null && el < 1){ x.s = F.shortS(x.s, g); x.d = F.nextD(x.d, g); }
  else { const r = F.R(el, x.s); x.s = F.nextS(x.d, x.s, r, g); x.d = F.nextD(x.d, g); }
  if(x.st === 1 || x.st === 3){
    if(!steps.length) review = true;
    else if(g === 1){ x.step = 0; wait = steps[0]; }
    else if(g === 2){ wait = x.step === 0 ? (steps.length >= 2 ? (steps[0] + steps[1]) / 2 : steps[0] * 1.5) : steps[x.step]; }
    else if(g === 3){ if(x.step + 1 >= steps.length) review = true; else { x.step++; wait = steps[x.step]; } }
    else review = true;
  } else { // review card
    if(g === 1){ x.lapses++; if(W.cfg.relearn.length){ x.st = 3; x.step = 0; wait = W.cfg.relearn[0] * 60e3; } else review = true; }
    else review = true;
  }
  x.reps++; x.last = now; x._iv = F.ivlF(x.s);
  if(review){ x.st = 2; x.step = 0; x.ivl = Math.max(1, Math.round(x._iv)); x.due = today + x.ivl; }
  else { x.due = now + wait; x.ivl = c.st === 2 || c.st === 3 ? c.ivl : 0; }
  return x;
}
// All four outcomes, with Anki's fuzz and its Hard < Good < Easy rules.
function outcomes(key, now = Date.now(), early = false){
  const c = cs(key), o = [1, 2, 3, 4].map(g => step1(key, c, g, now)), t = dnum(now);
  const f = FUZZ_TEST != null ? FUZZ_TEST : hash(key + ':' + c.reps);
  if(c.st === 2){
    const prev = early ? 0 : c.ivl | 0, [h, g, e] = [o[1], o[2], o[3]];   // reviewing ahead: no floor from the old interval
    h.ivl = withFuzz(h._iv, Math.max(minFuzz(h._iv, prev), 1), f);
    g.ivl = withFuzz(g._iv, Math.max(minFuzz(g._iv, prev), h.ivl + 1), f);
    e.ivl = withFuzz(e._iv, Math.max(minFuzz(e._iv, prev), g.ivl + 1), f);
    // Near the longest gap, Hard, Good and Easy would all land on about the same day (2mo 2mo 2mo).
    // Peter's rule: spread them. Good gets about three-quarters of Easy, Hard about two-thirds of Good.
    if(e.ivl >= Math.round(maxIvl() * 0.8)){
      g.ivl = Math.min(g.ivl, Math.round(e.ivl * (0.7 + 0.1 * f)));
      h.ivl = Math.max(1, Math.min(h.ivl, Math.round(g.ivl * (0.6 + 0.1 * f))));
    }
  } else {
    [0, 1, 2].forEach(i => { if(o[i].st === 2) o[i].ivl = withFuzz(Math.max(Math.round(o[i]._iv), 1), 1, f); });
    if(o[3].st === 2) o[3].ivl = withFuzz(Math.max(Math.round(o[3]._iv), 1), withFuzz(o[2]._iv, 1, f) + 1, f);
  }
  o.forEach(x => { if(x.st === 2) x.due = t + x.ivl; delete x._iv; });
  return o;
}
function fmtWait(x, now){
  if(x.st === 2){ const d = x.ivl; return d < 30 ? d + 'd' : d < 365 ? (d / 30).toFixed(d < 300 ? 1 : 0).replace('.0', '') + 'mo' : (d / 365).toFixed(1).replace('.0', '') + 'y'; }
  const m = Math.max(1, Math.round((x.due - now) / 60e3)); return m < 60 ? m + 'm' : (m / 60).toFixed(1).replace('.0', '') + 'h';
}

/* ---------------- today's queue (Anki v3 style) ---------------- */
function counts(now = Date.now()){
  const t = dnum(now), rec = W.day[t] || {n:0, r:0}, extra = (W.extra && W.extra[t]) || 0;
  let newLeft = Math.max(0, W.cfg.newDay + extra - rec.n), revLeft = Math.max(0, W.cfg.maxRev - rec.r);
  const learn = [], later = [], due = [], fresh = [], touched = new Set();
  if(W.cfg.bury) for(let i = W.log.length - 1; i >= 0 && dnum(W.log[i][0]) === t; i--) touched.add(W.log[i][1].slice(0, 5));
  KEYS.forEach(k => { const c = cs(k); if(c.sus) return;
    if(c.st === 1 || c.st === 3){ if(c.due <= now + LEARN_AHEAD) learn.push(k); else if(dnum(c.due) <= t) later.push(k); }
    else if(c.st === 2){ if(c.due <= t) due.push(k); }
    else fresh.push(k); });
  due.sort((a, b) => cs(a).due - cs(b).due || hash(a + t) - hash(b + t));
  const pickR = [], pickN = [], used = new Set(learn.map(k => k.slice(0, 5)));
  for(const k of due){ if(pickR.length >= revLeft) break; const id = k.slice(0, 5); if(W.cfg.bury && (used.has(id) || touched.has(id))) continue; used.add(id); pickR.push(k); }
  for(const k of fresh){ if(pickN.length >= newLeft) break; const id = k.slice(0, 5); if(W.cfg.bury && (used.has(id) || touched.has(id))) continue; used.add(id); pickN.push(k); }
  return {learn, later, rev:pickR, fresh:pickN, dueAll:due.length};
}
function laterLearning(now = Date.now()){ const t = dnum(now); return KEYS.map(cs).filter(c => (c.st === 1 || c.st === 3) && !c.sus && c.due > now + LEARN_AHEAD && dnum(c.due) <= t).map(c => c.due).sort((a, b) => a - b); }
// Spread new cards evenly through the reviews ("mix with reviews", Anki's default).
function interleave(rev, fresh){
  if(!fresh.length) return rev.slice(); if(!rev.length) return fresh.slice();
  const out = [], gap = (rev.length + fresh.length) / fresh.length; let ni = 0, ri = 0;
  for(let i = 0; i < rev.length + fresh.length; i++){ if(ni < fresh.length && i >= Math.round(ni * gap + gap / 2) - 1) out.push(fresh[ni++]); else if(ri < rev.length) out.push(rev[ri++]); else out.push(fresh[ni++]); }
  return out;
}

/* ---------------- review session ---------------- */
// Modes: 'due' (today's queue), 'ahead' (real reviews of words due in the next few days),
// 'hard' and 'dip' (practice only: answers don't change any schedule; minutes still count).
const wPrac = () => WR && (WR.mode === 'hard' || WR.mode === 'dip');
function wStart(mode = 'due', days = 1){
  if(!V){ toast('Words are still loading'); return; }
  let list;
  if(mode === 'ahead') list = wAheadKeys(days);
  else if(mode === 'hard') list = wHardKeys(20);
  else if(mode === 'dip') list = wDipKeys(20);
  else { mode = 'due'; const q = counts(); list = interleave(q.rev, q.fresh); }
  const fromSheet = $('overlay').classList.contains('on');
  WR = {mode, days, list, total: list.length, cur: null, flipped: false, t0: 0, hid: 0, undo: [], done: 0, ok: 0, nNew: 0, secs: 0, startSecs: wSecs(today()), seen: new Set(), missed: []};
  if(!wPick()){ toast(mode === 'due' ? 'Nothing due right now' : mode === 'ahead' ? 'Nothing due in that time' : 'No started words yet'); WR = null; return; }
  if(fromSheet) $('overlay').classList.remove('on');
  show('wreview'); try{ fromSheet ? history.replaceState({layer:'wreview'}, '') : history.pushState({layer:'wreview'}, ''); }catch(e){}
  wDraw();
}
function wStartedKeys(){ return KEYS.filter(k => { const c = cs(k); return c.st > 0 && !c.sus && wordOf(k.slice(0, 5)); }); }
function wOnePerWord(keys){ const seen = new Set(); return keys.filter(k => { const id = k.slice(0, 5); if(seen.has(id)) return false; seen.add(id); return true; }); }
function wAheadKeys(days){ const t = dnum(); return wOnePerWord(KEYS.filter(k => { const c = cs(k); return c.st === 2 && !c.sus && c.due > t && c.due <= t + days; }).sort((a, b) => cs(a).due - cs(b).due)); }
// Hardest: lapses, recent misses (last 60 days) and FSRS difficulty; the worse direction of each word.
function wHardKeys(n){
  const t = dnum(), miss = {};
  for(let i = W.log.length - 1; i >= 0; i--){ const e = W.log[i]; if(t - dnum(e[0]) > 60) break; if(e[2] === 1) miss[e[1]] = (miss[e[1]] || 0) + 1; }
  const best = {};
  wStartedKeys().forEach(k => { const c = cs(k), sc = (c.lapses || 0) * 3 + (miss[k] || 0) * 2 + (c.d || 5) + (c.st === 3 ? 3 : 0), id = k.slice(0, 5);
    if(!best[id] || sc > best[id].sc) best[id] = {k, sc}; });
  return shuffle(Object.values(best).sort((a, b) => b.sc - a.sc).slice(0, n).map(x => x.k));
}
function wDipKeys(n){ return wOnePerWord(shuffle(wStartedKeys())).slice(0, n); }
function wAheadSheet(){
  const n = d => wAheadKeys(d).length;
  openSheet('Review ahead', `<div class="sub">Real reviews of words that are coming up, done early. Their next dates are worked out from today.</div>
    ${[[1, 'Tomorrow\'s words'], [3, 'Next 3 days'], [7, 'Next 7 days']].map(([d, l]) => { const c = n(d);
      return `<button class="mode sm${c ? '' : ' disabled'}" onclick="${c ? `wStart('ahead',${d})` : `toast('Nothing due then')`}"><div class="ic" style="background:#0A66C2">${icon('repeat')}</div><div class="tx"><b>${l}</b><span>${c} word${c === 1 ? '' : 's'}</span></div></button>`; }).join('')}
    <button class="btn ghost" onclick="closeSheet()">Back</button>`);
}
function wPracticeHtml(){
  const ahead = wAheadKeys(1).length, started = wStartedKeys().length;
  const m = (ic, col, t, s, act, dis) => `<button class="mode sm${dis ? ' disabled' : ''}" onclick="${dis ? `toast('${dis}')` : act}"><div class="ic" style="background:${col}">${icon(ic)}</div><div class="tx"><b>${t}</b><span>${s}</span></div></button>`;
  return `<div class="sec-h">Extra practice</div>
    ${m('repeat', '#0A66C2', 'Review ahead', `Do upcoming reviews early. ${ahead} due tomorrow.`, 'wAheadSheet()', started ? '' : 'No words started yet')}
    ${m('target', '#C9372C', 'Hardest words', 'Your 20 most-missed words. Doesn\'t change their schedule.', "wStart('hard')", started ? '' : 'No words started yet')}
    ${m('shuffle', '#6B4FA8', 'Lucky dip', '20 random words you\'ve started. Doesn\'t change their schedule.', "wStart('dip')", started ? '' : 'No words started yet')}
    ${typeof gifRateStart === 'function' ? m('star', '#0B7A55', 'Rate GIFs', '👍 or 👎, one at a time. Your most-missed words first.', 'gifRateStart()', started ? '' : 'No words started yet') : ''}`;
}
function wPick(){
  if(wPrac()){ const k = WR.list.shift(); if(!k) return false; WR.cur = k; WR.flipped = false; WR.t0 = performance.now(); WR.hid = 0; return true; }
  const now = Date.now(), t = dnum(now);
  const learnDue = KEYS.filter(k => { const c = cs(k); return (c.st === 1 || c.st === 3) && !c.sus && c.due <= now; }).sort((a, b) => cs(a).due - cs(b).due);
  let k = learnDue[0];
  if(!k){ while(WR.list.length && (!KSET.has(WR.list[0]) || (cs(WR.list[0]).st !== 0 && cs(WR.list[0]).st !== 2))) WR.list.shift(); k = WR.list[0]; }
  if(!k){ const ahead = KEYS.filter(k => { const c = cs(k); return (c.st === 1 || c.st === 3) && !c.sus && c.due <= now + LEARN_AHEAD && dnum(c.due) <= t; }).sort((a, b) => cs(a).due - cs(b).due); k = ahead[0]; }
  if(!k) return false;
  if(WR.list[0] === k) WR.list.shift();
  WR.cur = k; WR.flipped = false; WR.t0 = performance.now(); WR.hid = 0;
  return true;
}
function wRemaining(){
  const now = Date.now(), t = dnum(now), inList = WR.list.map(cs);
  const l = KEYS.filter(k => { const c = cs(k); return (c.st === 1 || c.st === 3) && !c.sus && dnum(c.due) <= t; }).length;
  return {n: inList.filter(c => c.st === 0).length, l, r: inList.filter(c => c.st === 2).length};
}
function wAnswer(g){
  if(!WR || !WR.cur || !WR.flipped) return;
  if(wPrac()){   // practice: tally only; a miss comes back once at the end
    const k = WR.cur, d = today(), secs = Math.min(ANS_CAP, Math.max(0, (performance.now() - WR.t0 - WR.hid) / 1000)), first = !WR.seen.has(k);
    WR.seen.add(k); W.secs[d] = Math.round(wSecs(d) + secs); WR.secs += secs;
    WR.undo.push({k, g, first, secs, d, back: g === 1 && first}); if(WR.undo.length > 20) WR.undo.shift();
    if(first){ WR.done++; if(g > 1) WR.ok++; else WR.missed.push(k); }
    if(g === 1 && first) WR.list.push(k);
    wSave(); if(!wPick()) return wFinish(); return wDraw();
  }
  const k = WR.cur, now = Date.now(), prev = cs(k), o = outcomes(k, now, WR.mode === 'ahead')[g - 1], t = dnum(now);
  const secs = Math.min(ANS_CAP, Math.max(0, (performance.now() - WR.t0 - WR.hid) / 1000));
  const rec = dayRec(t), d = today();
  WR.undo.push({k, prev: W.c[k] ? Object.assign({}, W.c[k]) : null, rec: Object.assign({}, rec), t, secs, d, fromList: prev.st === 0 || prev.st === 2});
  if(WR.undo.length > 20) WR.undo.shift();
  W.c[k] = o;
  if(prev.st === 0){ rec.n++; WR.nNew++; } else if(prev.st === 2){ rec.r++; if(g > 1) rec.ok++; }
  W.log.push([now, k, g, Math.round(secs * 1000), prev.st, o.st === 2 ? o.ivl : 0]); if(W.log.length > WLOG_MAX) W.log.splice(0, W.log.length - WLOG_MAX);
  W.secs[d] = Math.round(wSecs(d) + secs); WR.secs += secs;
  WR.done++; if(g > 1) WR.ok++;
  wSave();
  if(!wPick()) return wFinish();
  wDraw();
}
function wUndo(){
  if(!WR || !WR.undo.length) return;
  if(wPrac()){ const u = WR.undo.pop();
    if(u.back){ const i = WR.list.lastIndexOf(u.k); if(i >= 0) WR.list.splice(i, 1); }
    if(u.first){ WR.seen.delete(u.k); WR.done--; if(u.g > 1) WR.ok--; else WR.missed.pop(); }
    W.secs[u.d] = Math.max(0, Math.round(wSecs(u.d) - u.secs)); WR.secs -= u.secs;
    if(WR.cur && WR.cur !== u.k) WR.list.unshift(WR.cur);
    WR.cur = u.k; WR.flipped = true; WR.t0 = performance.now(); WR.hid = 0; wSave(); show('wreview'); wDraw(); toast('Undone'); return; }
  const u = WR.undo.pop();
  if(u.prev) W.c[u.k] = u.prev; else delete W.c[u.k];
  W.day[u.t] = u.rec; W.log.pop(); W.secs[u.d] = Math.max(0, Math.round(wSecs(u.d) - u.secs)); WR.secs -= u.secs; WR.done--;
  if(WR.cur && WR.cur !== u.k && (cs(WR.cur).st === 0 || cs(WR.cur).st === 2)) WR.list.unshift(WR.cur);
  WR.cur = u.k; WR.flipped = true; WR.t0 = performance.now(); WR.hid = 0;
  wSave(); show('wreview'); wDraw(); toast('Undone');
}
function wFlip(){ if(!WR || WR.flipped) return; WR.flipped = true; wDraw(); }
function wFinish(){
  wSave(); try{ cloudSave(); }catch(e){}
  if(typeof tPrefetch === 'function') tPrefetch();
  if(wPrac()){
    const mins = Math.round(WR.secs / 60), tot = welshMinsToday(), mode = WR.mode;
    const missed = WR.missed.map(k => wordOf(k.slice(0, 5))).filter(Boolean);
    $('wbody').innerHTML = `<div class="w-done">${mascot('cheer', 'm')}<h1 class="h-title">${WR.ok === WR.done ? 'Perffaith!' : 'Da iawn!'}</h1>
      <p>${WR.ok} of ${WR.done} right first time · ${mins} min</p><p class="w-dim">Practice only: no schedules changed.</p>
      ${missed.length ? `<div class="card" style="text-align:left"><h3>Missed</h3><div class="w-list">${missed.map(w => `<button onclick="wEdit('${w.id}')"><span><b>${esc(w.cy)}</b> ${esc(w.en)}</span></button>`).join('')}</div></div>` : ''}
      ${tot ? `<button class="btn ghost" onclick="logToStreaks(${tot})">${icon('flame')}Log ${tot} min Welsh in Streaks</button>` : ''}
      <button class="btn ghost" onclick="wStart('${mode}')">${icon('shuffle')}Another round</button>
      <button class="btn" onclick="wLeave()">Done</button></div>`;
    $('wfoot').innerHTML = ''; $('wcounts').innerHTML = ''; WR.cur = null; return;
  }
  const mins = Math.round(WR.secs / 60), pct = WR.done ? Math.round(WR.ok / WR.done * 100) : 0, later = laterLearning();
  const tot = welshMinsToday();
  $('wbody').innerHTML = `<div class="w-done">${mascot('cheer', 'm')}<h1 class="h-title">${WR.done ? 'Da iawn!' : 'All done'}</h1>
    <p>${WR.done} card${WR.done === 1 ? '' : 's'} · ${WR.nNew} new · ${mins} min · ${pct}% not forgotten</p>
    ${later.length ? `<p class="w-dim">${later.length} learning card${later.length > 1 ? 's' : ''} come back at ${new Date(later[0]).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})}. Open Words again then.</p>` : `<p class="w-dim">Nothing else due today.</p>`}
    ${tot ? `<button class="btn ghost" onclick="logToStreaks(${tot})">${icon('flame')}Log ${tot} min Welsh in Streaks</button>` : ''}
    <button class="btn" onclick="wLeave()">Done</button></div>`;
  $('wfoot').innerHTML = ''; $('wcounts').innerHTML = ''; WR.cur = null;
}
function wLeave(){
  if(typeof tPrefetch === 'function') setTimeout(tPrefetch, 500);
  if(WR && WR.done){ try{ cloudSave(); }catch(e){} }
  WR = null; show('home'); renderTab();
  if(history.state && history.state.layer === 'wreview'){ SKIP_POP = true; history.back(); }
}
function wQuit(){ if(!WR || !WR.done || confirm('Stop for now? Answers so far are saved.')) wLeave(); }
const welshMinsToday = () => Math.floor((secsOn(today()) + wSecs(today()) + (typeof tSecs === 'function' ? tSecs(today()) : 0)) / 60);

/* ---------------- card faces ---------------- */
function pinkWrap(w, html, allow){ return allow && w.g === 'f' ? `<div class="w-card w-fem"><div class="w-ribbon">♀ feminine · benywaidd</div>${html}</div>` : `<div class="w-card">${html}</div>`; }
function backHtml(w, dir){
  const chips = `<div class="w-chips"><span class="w-chip">${esc(TYPE_LABEL[w.type] || w.type || '')}</span>${w.g ? `<span class="w-chip w-g-${esc(w.g)}">${{m:'masculine', f:'feminine', pl:'plural noun'}[w.g] || esc(w.g)}</span>` : ''}${w.pl ? `<span class="w-chip">pl. ${esc(w.pl)}</span>` : ''}</div>`;
  const gifOn = typeof gifIs === 'function' && gifIs(w.img), oldHook = w.hook ? `<div class="w-hookold w-old-${esc(w.hk || 'sound')}"><span>${{sound:'🔊', link:'🔗', cue:'🔤'}[w.hk] || '💡'} ${esc(HOOK_NAME[w.hk] || 'Memory hook')}</span>${esc(w.hook)}</div>` : '';
  // A rebuilt GIF's own words replace a sound-alike hook; a real link (word family) stays, as it is a fact.
  const hook = gifOn ? `<div class="w-hook">${picImg(w.img)}<div class="w-gifcap" data-gifcap="${esc(w.img)}"></div>${oldHook}${typeof gifRateRow === 'function' ? gifRateRow(w.id) : ''}</div>` : w.hook ? `<div class="w-hook w-hk-${esc(w.hk || 'sound')}">${w.img && typeof picImg === 'function' ? picImg(w.img) : ''}<span>${{sound:'🔊', link:'🔗', cue:'🔤'}[w.hk] || '💡'} ${esc(HOOK_NAME[w.hk] || 'Memory hook')}</span>${esc(w.hook)}</div>` : w.img && typeof picImg === 'function' ? picImg(w.img) : '';
  const ns = (w.n ? `<div class="w-ns">North: ${esc(w.n)}</div>` : '') + (w.s ? `<div class="w-ns">South: ${esc(w.s)}</div>` : '');
  const F = typeof famFor === 'function' ? famFor(w) : {html: '', ex: false}, fam = F.html;   // often the panel already holds this card's own example
  const ex = w.exCy && !F.ex ? `<div class="w-ex"><div>${esc(w.exCy)}</div><small>${esc(w.exEn || '')}</small></div>` : '';
  const notes = w.notes ? `<div class="w-notes">${esc(w.notes)}</div>` : '';
  const check = w.status === 'CHECK' ? `<div class="w-check">Check this card · <button onclick="event.stopPropagation();wChecked('${w.id}')">Looks right</button></div>` : '';
  const head = dir === 'f'
    ? `<div class="w-recap"><b>${esc(w.en)}</b>${w.sense ? ' · ' + esc(w.sense) : ''}</div><hr><div class="w-big w-ans">${esc(w.cy)}</div>`
    : `<div class="w-recap"><b>${esc(w.cy)}</b></div><hr><div class="w-big w-ans">${esc(w.en)}</div>${w.sense ? `<div class="w-sense">${esc(w.sense)}</div>` : ''}${w.also ? `<div class="w-also">Also: ${esc(w.also)}</div>` : ''}`;
  const pic = typeof picOpen === 'function' ? `<button class="w-picbtn" data-picfor="${esc(w.id)}" onclick="event.stopPropagation();picOpen('${w.id}')">🖼 ${picBtnText(w)}</button>` : '';
  return pinkWrap(w, head + hook + pic + chips + ns + fam + ex + notes + check, true);
}
function frontHtml(w, dir){
  return dir === 'f'
    ? pinkWrap(w, `<div class="w-front"><div class="w-big">${esc(w.en)}</div><div class="w-sense"><span class="w-pos">${esc(w.pos || TYPE_LABEL[w.type] || '')}</span>${w.sense ? '(' + esc(w.sense) + ')' : ''}</div></div>`, false)
    : pinkWrap(w, `<div class="w-front"><div class="w-big">${esc(w.cy)}</div><div class="w-sense"><span class="w-pos">${esc(TYPE_LABEL[w.type] || '')}</span></div></div>`, true);
}
function wDraw(){
  const k = WR.cur, w = wordOf(k.slice(0, 5)), dir = k.slice(-1), c = cs(k), rem = wRemaining();
  const kind = c.st === 0 ? 'n' : c.st === 2 ? 'r' : 'l', prac = wPrac();
  if(prac){ $('wcounts').innerHTML = `<span class="w-prac">${WR.mode === 'hard' ? 'Hardest words' : 'Lucky dip'} · ${WR.list.length + 1} left</span>`; $('wundo').disabled = !WR.undo.length;
    if(!w){ WR.cur = null; if(!wPick()) return wFinish(); return wDraw(); }
    $('wbody').innerHTML = `<div class="w-stage" onclick="wFlip()"><span class="w-tag w-tag-p">Practice</span>${WR.flipped ? backHtml(w, dir) : frontHtml(w, dir)}</div>`; $('wbody').scrollTop = 0; if(WR.flipped && typeof picFill === 'function') picFill();
    $('wfoot').innerHTML = WR.flipped ? `<div class="w-grades w-grades2"><button class="w-gr w-gr1" onclick="wAnswer(1)">Missed it</button><button class="w-gr w-gr3" onclick="wAnswer(3)">Got it</button></div>` : `<button class="btn blue" onclick="wFlip()">Show answer</button>`;
    return; }
  $('wcounts').innerHTML = `<span class="wn ${kind === 'n' ? 'on' : ''}">${rem.n + (kind === 'n' ? 1 : 0)}</span><span class="wl ${kind === 'l' ? 'on' : ''}">${rem.l}</span><span class="wr ${kind === 'r' ? 'on' : ''}">${rem.r + (kind === 'r' ? 1 : 0)}</span>`;
  $('wundo').disabled = !WR.undo.length;
  if(!w){ WR.cur = null; if(!wPick()) return wFinish(); return wDraw(); }
  const tag = c.st === 0 ? '<span class="w-tag w-tag-n">New</span>' : c.st === 2 ? (WR.mode === 'ahead' ? '<span class="w-tag w-tag-p">Early review</span>' : '') : `<span class="w-tag w-tag-l">${c.st === 3 ? 'Relearning' : 'Learning'}</span>`;
  $('wbody').innerHTML = `<div class="w-stage" onclick="wFlip()">${tag}${WR.flipped ? backHtml(w, dir) : frontHtml(w, dir)}</div>`; $('wbody').scrollTop = 0; if(WR.flipped && typeof picFill === 'function') picFill();
  if(!WR.flipped){ $('wfoot').innerHTML = `<button class="btn blue" onclick="wFlip()">Show answer</button>`; return; }
  const now = Date.now(), o = outcomes(k, now, WR.mode === 'ahead'), lab = ['Again', 'Hard', 'Good', 'Easy'];
  $('wfoot').innerHTML = `<div class="w-grades">${o.map((x, i) => `<button class="w-gr w-gr${i + 1}" onclick="wAnswer(${i + 1})"><small>${fmtWait(x, now)}</small>${lab[i]}</button>`).join('')}</div>`;
}
function wChecked(id){ const w = wordOf(id); if(!w) return; wSetEdit(id, {status:'Draft'}); if(WR && WR.cur) wDraw(); toast('Marked as checked'); }

/* ---------------- Words tab ---------------- */
function wStats(){
  const t = dnum(), F = fsrs(); let started = 0, mature = 0, young = 0, newF = 0, liveF = 0;
  KEYS.forEach(k => { if(!k.endsWith(':f')) return; liveF++; const c = cs(k); if(c.st === 0) newF++; else { started++; if(c.st === 2 && c.ivl >= 21) mature++; else young++; } });
  const fc = Array(14).fill(0); KEYS.forEach(k => { const c = cs(k); if(c.st === 2 && !c.sus){ const i = Math.max(0, c.due - t); if(i < 14) fc[i]++; } else if((c.st === 1 || c.st === 3) && !c.sus){ const i = Math.max(0, dnum(c.due) - t); if(i < 14) fc[i]++; } });
  let rv = 0, rok = 0; const since = Date.now() - 30 * DAY; W.log.forEach(e => { if(e[0] >= since && e[4] === 2){ rv++; if(e[2] > 1) rok++; } });
  const wk = [...Array(7)].map((_, i) => { const d = addDays(today(), i - 6); return {d, m: Math.round(wSecs(d) / 60)}; });
  return {started, mature, young, newF, liveF, fc, ret: rv ? rok / rv : null, rv, wk};
}
function paceLine(st){
  const t = dnum(), by = isoD(W.cfg.by), daysLeft = Math.max(1, by - t), need = Math.ceil(st.newF / daysLeft);
  if(!st.newF) return {html: `<b>Every word started.</b> Reviews only from here.`, need: 0};
  const finish = t + Math.ceil(st.newF / Math.max(1, W.cfg.newDay)) - 1, diff = by - finish;
  const ok = diff >= 0, wkDiff = Math.round(Math.abs(diff) / 7);
  return {ok, need, html: ok
    ? `<b class="w-ok">On track.</b> At ${W.cfg.newDay} new a day, the last word starts on <b>${dNice(finish)}</b>${wkDiff ? `, ${wkDiff} week${wkDiff > 1 ? 's' : ''} before your target` : ', just in time'} (${dNice(by)}).`
    : `<b class="w-bad">Behind.</b> At ${W.cfg.newDay} new a day you finish on <b>${dNice(finish)}</b>, ${wkDiff || 1} week${wkDiff > 1 ? 's' : ''} after your target (${dNice(by)}). You need <b>${need} a day</b>.`};
}
function forecastSvg(fc){
  const mx = Math.max(10, ...fc), W_ = 320, H = 92, bw = W_ / fc.length;
  return `<svg class="w-fc" viewBox="0 0 ${W_} ${H + 18}">${fc.map((v, i) => { const h = Math.round(v / mx * H); return `<rect x="${i * bw + 3}" y="${H - h}" width="${bw - 6}" height="${Math.max(h, 1)}" rx="3" fill="${i ? '#A9C8EC' : '#0A66C2'}"/>${v ? `<text x="${i * bw + bw / 2}" y="${H - h - 3}" text-anchor="middle">${v}</text>` : ''}<text x="${i * bw + bw / 2}" y="${H + 14}" text-anchor="middle" class="w-ax${i ? '' : ' w-ax0'}">${new Date((dnum() + i) * DAY).toLocaleDateString('en-GB', {weekday:'narrow', timeZone:'UTC'})}</text>`; }).join('')}</svg>`;
}
function wTodayNums(){
  const q = counts(), t = dnum(), rec = W.day[t] || {n:0, r:0}, later = laterLearning();
  const n = q.fresh.length, lNow = q.learn.length, l = lNow + q.later.length, r = q.rev.length;
  let answered = 0; for(let i = W.log.length - 1; i >= 0 && dnum(W.log[i][0]) === t; i--) answered++;
  const est = Math.max(1, Math.round((n * 25 + l * 10 + r * 9) / 60));
  return {n, l, lNow, r, any: n + lNow + r, later, answered, est, frac: answered + n + l + r ? answered / (answered + n * 2 + l + r) : 1};
}
// Today hub card
function wordsToday(){
  if(!V) return `<div class="hub-card w"><div class="hc-top"><div class="hc-ic">${icon('cards')}</div><div><h3>Words</h3><p>Loading…</p></div></div></div>`;
  const x = wTodayNums(), mins = Math.round(wSecs(today()) / 60);
  const line = x.any ? [x.r ? x.r + ' to review' : '', x.l ? x.l + ' learning' : '', x.n ? x.n + ' new' : ''].filter(Boolean).join(' · ') + ` · ~${x.est} min`
    : x.later.length ? `Done for now · ${x.later.length} back at ${new Date(x.later[0]).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})}` : `Done for today${mins ? ` · ${mins} min` : ''}`;
  return `<div class="hub-card w"><div class="hc-top"><div class="hc-ring">${ring(x.any ? x.frac : 1, '#0A66C2', 54, 6)}<b>${x.any ? x.r + x.n + x.lNow : icon('check')}</b></div>
    <div><h3>Words</h3><p>${line}</p></div></div>
    ${x.any ? `<button class="btn blue" onclick="wStart()">${icon('play')}${x.answered ? 'Continue words' : 'Start words'}</button>` : `<button class="btn ghost" onclick="wMore()">${icon('plus')}Learn 10 more words</button><button class="btn ghost" onclick="go('words')">${icon('target')}More practice</button>`}</div>`;
}
function renderWords(){
  const el = $('tab-words'); if(!el) return;
  if(!V){ el.innerHTML = '<p style="text-align:center;color:var(--dim);margin-top:40px">Loading words…</p>'; return; }
  if(WQ) return renderWordSearch(el);
  const x = wTodayNums(), st = wStats(), later = x.later, mins = Math.round(wSecs(today()) / 60);
  const check = WORDS.filter(w => w.status === 'CHECK');
  el.innerHTML = `
  <div class="w-pichome"><button class="w-picbar" data-picbar hidden onclick="picFromBar()"></button></div>
  <div class="daily w-hero">
    <div class="w-hcounts"><div><b class="wn">${x.n}</b><small>new</small></div><div><b class="wl">${x.l}</b><small>learning</small></div><div><b class="wr">${x.r}</b><small>to review</small></div></div>
    <p>${x.any ? `About ${x.est} min.` : (later.length ? `Done for now. ${later.length} learning card${later.length > 1 ? 's' : ''} back at ${new Date(later[0]).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})}.` : 'All done for today.')}${mins ? ` ${mins} min of words today.` : ''}</p>
    ${x.any ? `<button class="btn" onclick="wStart()">${icon('play')}Start</button>` : `<button class="btn" onclick="wMore()">${icon('plus')}Learn 10 more new words today</button>`}
  </div>
  ${wPracticeHtml()}
  <div class="w-search"><input id="wq" type="search" placeholder="Find a word (English or Welsh)" autocomplete="off" autocapitalize="off" spellcheck="false" oninput="WQ=this.value;renderWords()" value="">
    <button class="btn sm blue" onclick="wEdit(null)" aria-label="Add a word">${icon('plus')}Add</button></div>
  ${check.length ? `<div class="card"><h3>To check (${check.length})</h3><p class="w-dim">Drafted from your snaps. Open one to fix it, or tick it off on the card.</p><div class="w-list">${check.slice(0, 12).map(w => `<button onclick="wEdit('${w.id}')"><span><b>${esc(w.cy)}</b> ${esc(w.en)}</span>${wStateLabel(w.id + ':f')}</button>`).join('')}</div></div>` : ''}
  <button class="card w-mini" onclick="TAB='progress';PSUB='words';go('progress')">
    <div class="w-bar"><s style="width:${st.liveF ? st.mature / st.liveF * 100 : 0}%"></s><i style="width:${st.liveF ? st.started / st.liveF * 100 : 0}%"></i></div>
    <span><b>${st.started.toLocaleString()}</b> of ${st.liveF.toLocaleString()} words started · ${st.mature.toLocaleString()} known well</span><em>Path to 2,000 ${icon('chev')}</em></button>
  <button class="btn ghost" onclick="wSettings()">${icon('gear')}Words settings</button>
  <p class="w-dim" style="text-align:center;margin-top:14px">${WORDS.length.toLocaleString()} words · ${KEYS.length.toLocaleString()} cards${W.anki ? ` · Anki history imported ${esc(fmtWhen(W.ankiAt))}` : ' · Anki history not imported yet'}</p>`;
  if(typeof picStatus === 'function') picStatus();
}
/* ---------------- Progress → Words: the path to 1,000 / 1,500 / 2,000 ---------------- */
const MILESTONES = [1000, 1500, 2000];
function wHistory(){
  // Day by day: words started (first answer on the English→Welsh card) and words known well (interval 21+ days).
  const started = new Set(), ivl = {}, out = []; let mature = 0, day = null;
  const push = () => { if(day != null) out.push({d: day, s: started.size, m: mature}); };
  W.log.forEach(e => { const k = e[1]; if(!k || !k.endsWith(':f')) return; const d = dnum(e[0]);
    if(d !== day){ push(); day = d; }
    started.add(k); const was = (ivl[k] || 0) >= 21, now = (e[5] || 0) >= 21; ivl[k] = e[5] || 0; mature += (now ? 1 : 0) - (was ? 1 : 0); });
  push(); return out;
}
function wordsAtExam(date){
  if(!V) return null; const st = wStats(), t = dnum(), ex = isoD(date), days = Math.max(0, ex - t);
  const at = Math.min(2000, st.started + W.cfg.newDay * days), r10 = Math.round(at / 10) * 10;
  return {now: st.started, goal: 2000, line: `At ${W.cfg.newDay} new a day you'll have started about <b>${r10.toLocaleString()}</b> words by the exam${at > st.liveF ? ` (your list has ${st.liveF.toLocaleString()} so far)` : ''}.`};
}
function pathwaySvg(st){
  const t = dnum(), hist = wHistory(), nd = Math.max(1, W.cfg.newDay);
  const ex = C && C.goal && C.goal.date ? isoD(C.goal.date) : null;
  const t0 = hist.length ? Math.min(hist[0].d, t) : t - 14;
  const reach = m => t + Math.max(0, Math.ceil((m - st.started) / nd));
  const t1 = Math.min(t + 900, Math.max(reach(2000) + 10, ex ? ex + 21 : 0, t + 30));
  const Wd = 340, H = 230, L = 40, R = 12, T = 14, B = 26, X = d => L + (d - t0) / (t1 - t0) * (Wd - L - R), Y = v => T + (1 - v / 2000) * (H - T - B);
  const fmt = d => { const x = new Date(d * DAY); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getUTCMonth()] + " '" + String(x.getUTCFullYear()).slice(2); };
  let g = '';
  [0, 500, 1000, 1500, 2000].forEach(v => { g += `<line x1="${L}" x2="${Wd - R}" y1="${Y(v)}" y2="${Y(v)}" class="${MILESTONES.includes(v) ? 'pw-ms' : 'pw-grid'}"/><text x="${L - 5}" y="${Y(v) + 4}" text-anchor="end" class="pw-ax${MILESTONES.includes(v) ? ' b' : ''}">${v ? v.toLocaleString() : 0}</text>`; });
  // month ticks
  for(let d = t0; d <= t1; d++){ const dt = new Date(d * DAY); if(dt.getUTCDate() === 1 && (dt.getUTCMonth() % 2 === 0)) g += `<text x="${X(d)}" y="${H - 8}" text-anchor="middle" class="pw-ax">${fmt(d)}</text><line x1="${X(d)}" x2="${X(d)}" y1="${H - B}" y2="${H - B + 4}" class="pw-grid"/>`; }
  // list end
  if(st.liveF < 2000) g += `<rect x="${L}" y="${Y(2000)}" width="${Wd - R - L}" height="${Y(st.liveF) - Y(2000)}" class="pw-gap"/><text x="${Wd - R - 4}" y="${Y(st.liveF) - 5}" text-anchor="end" class="pw-ax">beyond your list: words not added yet</text>`;
  if(ex && ex <= t1) g += `<line x1="${X(ex)}" x2="${X(ex)}" y1="${T}" y2="${H - B}" class="pw-exam"/><text x="${X(ex) - 4}" y="${T + 10}" text-anchor="end" class="pw-ax b">Exam</text>`;
  // history
  const pts = hist.concat([{d: t, s: st.started, m: st.mature}]);
  const line = k => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.d).toFixed(1)},${Y(p[k]).toFixed(1)}`).join('');
  if(pts.length > 1){ g += `<path d="${line('s')}" class="pw-s"/><path d="${line('m')}" class="pw-m"/>`; }
  // projection at the current pace
  const end = reach(2000);
  g += `<path d="M${X(t)},${Y(st.started)}L${X(Math.min(end, t1))},${Y(Math.min(2000, st.started + (Math.min(end, t1) - t) * nd))}" class="pw-proj"/>`;
  MILESTONES.forEach(m => { if(st.started >= m) return; const d = reach(m); if(d > t1) return;
    g += `<circle cx="${X(d)}" cy="${Y(m)}" r="4.5" class="pw-dot${m > st.liveF ? ' off' : ''}"/>`; });
  g += `<circle cx="${X(t)}" cy="${Y(st.started)}" r="5" class="pw-now"/>`;
  return `<svg class="pw" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Words started over time, with the path to 1,000, 1,500 and 2,000">${g}</svg>`;
}
function renderWordsProgress(el){
  if(!el) return; if(!V){ el.innerHTML = '<p style="text-align:center;color:var(--dim);margin-top:40px">Loading words…</p>'; return; }
  const st = wStats(), pl = paceLine(st), t = dnum(), nd = Math.max(1, W.cfg.newDay);
  const ex = C && C.goal && C.goal.date ? isoD(C.goal.date) : null;
  const rows = MILESTONES.map(m => { const done = st.started >= m, d = t + Math.max(0, Math.ceil((m - st.started) / nd));
    return `<div class="ms-row${done ? ' done' : ''}"><div class="ms-n">${m.toLocaleString()}</div><div class="ms-bar"><s style="width:${Math.min(100, st.mature / m * 100)}%"></s><i style="width:${Math.min(100, st.started / m * 100)}%"></i></div>
      <div class="ms-d">${done ? 'Reached' : dNice(d)}${!done && ex ? `<small class="${d <= ex ? 'ok' : 'late'}">${d <= ex ? 'before the exam' : 'after the exam'}</small>` : ''}${!done && m > st.liveF ? '<small>needs new words added</small>' : ''}</div></div>`; }).join('');
  el.innerHTML = `
  <div class="card"><h3>Path to 2,000 words</h3>${pathwaySvg(st)}
    <div class="w-legend"><span><u class="s"></u>started</span><span><u class="m"></u>known well (21+ days)</span><span><u class="p"></u>at ${nd} new a day</span></div></div>
  <div class="card"><h3>Milestones</h3>${rows}<p class="w-dim">Dates are when the last word of each milestone gets started at ${nd} new a day. Pale bar: started · dark bar: known well.</p>
    <p>${pl.html}</p>${pl.need && !pl.ok ? `<button class="btn sm blue" onclick="wSetCfg({newDay:${pl.need}});renderTab()">Set ${pl.need} new a day</button>` : ''}</div>
  <div class="card sumgrid"><div><b>${st.mature.toLocaleString()}</b><span>Known well</span></div><div><b>${st.young.toLocaleString()}</b><span>Learning</span></div>
    <div><b>${st.newF.toLocaleString()}</b><span>Not started</span></div><div><b>${st.ret == null ? '–' : Math.round(st.ret * 100) + '%'}</b><span>Remembered (30 days)</span></div></div>
  <div class="card"><h3>Reviews coming up</h3>${forecastSvg(st.fc)}
    <div class="w-week">${st.wk.map(x => `<div><i><u style="height:${Math.min(100, x.m / 15 * 100)}%"></u></i>${new Date(x.d + 'T12:00').toLocaleDateString('en-GB', {weekday:'narrow'})}<br>${x.m}m</div>`).join('')}</div>
    <p class="w-dim">Bars: minutes on words each day this week.</p></div>`;
}
function wMore(){ const t = dnum(); W.extra[t] = (W.extra[t] || 0) + 10; wSave(); renderTab(); wStart(); }
function wStateLabel(k){
  const c = cs(k), t = dnum();
  if(c.sus) return '<span class="w-st">paused</span>';
  if(c.st === 0) return '<span class="w-st n">new</span>';
  if(c.st !== 2) return '<span class="w-st l">learning</span>';
  const d = c.due - t; return `<span class="w-st ${c.ivl >= 21 ? 'm' : 'y'}">${d <= 0 ? 'due' : d < 30 ? 'in ' + d + 'd' : 'in ' + Math.round(d / 30) + 'mo'}</span>`;
}
function renderWordSearch(el){
  if(!$('wlist')){
    el.innerHTML = `<div class="w-search"><input id="wq" type="search" placeholder="Find a word (English or Welsh)" autocomplete="off" autocapitalize="off" spellcheck="false" oninput="WQ=this.value;if(WQ)wSearchList();else renderWords()">
    <button class="btn sm ghost" onclick="WQ='';renderWords()">Close</button></div><div class="w-list" id="wlist"></div>`;
    const i = $('wq'); i.value = WQ; i.focus(); try{ i.setSelectionRange(WQ.length, WQ.length); }catch(e){}
  }
  wSearchList();
}
function wSearchList(){
  const qn = norm(WQ);
  const hits = WORDS.filter(w => norm(w.en).includes(qn) || norm(w.cy).includes(qn) || (w.sense && norm(w.sense).includes(qn)) || w.id.toLowerCase() === qn)
    .sort((a, b) => (norm(a.en) === qn || norm(a.cy) === qn ? 0 : 1) - (norm(b.en) === qn || norm(b.cy) === qn ? 0 : 1)).slice(0, 40);
  $('wlist').innerHTML = `${hits.map(w => `<button onclick="wEdit('${w.id}')"><span><b>${esc(w.cy)}</b> ${esc(w.en)}${w.sense ? ` <i>(${esc(w.sense)})</i>` : ''}</span>${w.status === 'Dropped' ? '<span class="w-st">removed</span>' : wStateLabel(w.id + ':f')}</button>`).join('') || '<p class="w-dim">No match. <button class="btn sm blue" onclick="wEdit(null,WQ)">Add it</button></p>'}`;
}

/* ---------------- edit / add ---------------- */
function wSetEdit(id, ch){
  if(id[0] === 'A'){ const a = W.add.find(x => x.id === id); if(a) Object.assign(a, ch); }
  else { const base = (V.cards.find(x => x.id === id)) || {}, e = Object.assign({}, W.ed[id] || {}, ch);
    Object.keys(e).forEach(f => { if((e[f] || '') === (base[f] || '')) delete e[f]; });
    if(Object.keys(e).length) W.ed[id] = e; else delete W.ed[id]; }
  wSave(); rebuildWords();
}
function wEdit(id, seed){
  const w = id ? wordOf(id) : {en: seed && /[a-z]/i.test(seed) ? seed : '', cy: '', type: 'noun'};
  if(!w) return;
  const sel = (f, opts) => `<select id="wf-${f}">${opts.map(([v, l]) => `<option value="${v}" ${(w[f] || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const field = ([f, l]) => `<label>${l}${f === 'type' ? sel('type', Object.entries(TYPE_LABEL)) : f === 'g' ? sel('g', [['', '—'], ['m', 'masculine'], ['f', 'feminine'], ['pl', 'plural noun']]) : f === 'hk' ? sel('hk', [['', '—'], ['sound', 'Sounds like'], ['link', 'Real link'], ['cue', 'Letter cue']])
    : ['notes', 'hook', 'exCy', 'exEn', 'also'].includes(f) ? `<textarea id="wf-${f}" rows="2">${esc(w[f] || '')}</textarea>` : `<input id="wf-${f}" value="${esc(w[f] || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">`}</label>`;
  let info = '';
  if(id){
    const keys = [id + ':f'].concat(w.rev ? [id + ':r'] : []);
    info = `<div class="w-info">${keys.map(k => { const c = cs(k), hist = W.log.filter(e => e[1] === k).slice(-8);
      return `<div><b>${k.endsWith(':f') ? 'English → Welsh' : 'Welsh → English'}</b> ${wStateLabel(k)}<br><small>${c.reps} review${c.reps === 1 ? '' : 's'} · ${c.lapses} forgotten${c.s != null ? ` · memory strength ${c.s < 10 ? c.s.toFixed(1) : Math.round(c.s)} days` : ''}${c.st === 2 ? ` · next ${dNice(c.due)}` : ''}</small>
      ${hist.length ? `<div class="w-hist">${hist.map(e => `<span class="g${e[2]}" title="${new Date(e[0]).toLocaleString('en-GB')}">${['', 'Again', 'Hard', 'Good', 'Easy'][e[2]]}</span>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
  }
  openSheet(id ? 'Edit word' : 'Add a word', `<div class="w-form">${WFIELDS.map(field).join('')}</div>
    <button class="btn" onclick="wSaveEdit(${id ? `'${id}'` : 'null'})">${id ? 'Save' : 'Add word'}</button>
    ${id ? info + `<div class="w-actions">
      ${w._edited ? `<button class="btn sm ghost" onclick="wRevert('${id}')">Undo my edits</button>` : ''}
      ${typeof picOpen === 'function' ? `<button class="btn sm ghost" onclick="picOpen('${id}')">${w.img ? 'Change the memory picture' : 'Add a memory picture'}</button>` : ''}
      <button class="btn sm ghost" onclick="wForget('${id}')">Start this word again</button>
      <button class="btn sm ${w.status === 'Dropped' ? 'blue' : 'red'}" onclick="wDrop('${id}')">${w.status === 'Dropped' ? 'Put back in reviews' : 'Remove from reviews'}</button></div>
      <p class="w-dim">ID ${id}${w._edited ? ' · edited on this phone' : ''}${w._added ? ' · added on this phone' : ''}</p>` : '<p class="w-dim">New words go to the front of the new-card queue.</p>'}`,
    id ? (w.cy + ' · ' + w.en) : '');
}
function wSaveEdit(id){
  const ch = {}; WFIELDS.forEach(([f]) => { const e = $('wf-' + f); if(e) ch[f] = e.value.trim(); });
  if(!ch.en || !ch.cy){ toast('English and Welsh are both needed'); return; }
  ch.pos = /^to /i.test(ch.en) ? 'verb' : (id && wordOf(id) && wordOf(id).type === ch.type ? wordOf(id).pos : TYPE_LABEL[ch.type]);
  if(!ch.hook) ch.hk = ''; else if(!ch.hk) ch.hk = 'sound';
  if(id){ wSetEdit(id, ch); toast('Saved'); }
  else {
    const nid = 'A' + String(W.nextA++).padStart(4, '0');
    const dup = WORDS.some(w => w.cy === ch.cy && w.status !== 'Dropped');
    W.add.push(Object.assign({id: nid, rev: !dup, status: 'Draft', tags: 'added'}, ch));
    // Put it at the front of the new queue: new cards are ordered by list position, so give it a head start.
    W.front = (W.front || []).concat(nid);
    wSave(); rebuildWords(); toast('Added');
  }
  closeSheet(); if(WR && WR.cur) wDraw(); else renderTab();
}
function wRevert(id){ if(!confirm('Go back to the original version of this word?')) return; if(id[0] !== 'A'){ delete W.ed[id]; wSave(); rebuildWords(); } closeSheet(); if(WR && WR.cur) wDraw(); else renderTab(); }
function wForget(id){ if(!confirm('Reset this word to new? Its review history is kept in the log.')) return; delete W.c[id + ':f']; delete W.c[id + ':r']; wSave(); closeSheet(); renderTab(); toast('Word reset to new'); }
function wDrop(id){ const w = wordOf(id); wSetEdit(id, {status: w.status === 'Dropped' ? 'Draft' : 'Dropped'}); closeSheet(); if(WR && WR.cur && WR.cur.slice(0, 5) === id){ if(!wPick()) return wFinish(); } if(WR && WR.cur) wDraw(); else renderTab(); toast(w.status === 'Dropped' ? 'Back in reviews' : 'Removed from reviews'); }
function wEditCur(){ if(WR && WR.cur) wEdit(WR.cur.slice(0, 5)); }

/* ---------------- Snap: words found in a photo ---------------- */
function findWord(cy){
  const n = norm(cy); if(!n) return null;
  return WORDS.find(w => w.status !== 'Dropped' && [w.cy, w.n, w.s].filter(Boolean).flatMap(x => String(x).split('/')).some(x => norm(x) === n)) || null;
}
function snapWordsHtml(i){
  const e = S.explains[i], r = e.r, added = e.added || {}, nc = {}; (r.new_cards || []).forEach(c => nc[norm(c.cy)] = c);
  const seen = new Set(), rows = [];
  (r.words || []).forEach(w => { const k = norm(w.cy); if(!k || seen.has(k)) return; seen.add(k);
    const mine = (added[k] && wordOf(added[k])) || findWord(w.cy), card = nc[k];
    let right;
    if(mine){ const c = cs(mine.id + ':f'), pri = (W.pri || []).includes(mine.id);
      right = c.st === 0 && !mine._added ? (pri ? '<span class="w-st n">learning next</span>' : `<button class="w-st n" onclick="wSnapNext(${i},'${mine.id}')">learn next</button>`) : wStateLabel(mine.id + ':f'); }
    else if(card) right = `<label class="snap-tick"><input type="checkbox" data-k="${esc(k)}" checked> new</label>`;
    else right = '<span class="w-st">not in your list</span>';
    rows.push(`<div class="snap-w${!mine && card ? ' new' : ''}"><div><b>${esc(w.seen || w.cy)}</b>${w.seen && norm(w.seen) !== k ? ` <i>→ ${esc(w.cy)}</i>` : ''} · ${esc(w.en)}${w.note ? `<small>${esc(w.note)}</small>` : ''}</div>${right}</div>`); });
  const nNew = (r.words || []).filter(w => !findWord(w.cy) && !added[norm(w.cy)] && nc[norm(w.cy)]).length;
  return `<div class="xbox"><h4>Words</h4>${rows.join('')}
    ${nNew ? `<button class="btn blue" onclick="wSnapAdd(${i})">${icon('plus')}Add ticked new words</button><p class="w-dim">They go to the front of your new words, marked "check" so you can fix anything as they come up.</p>` : ''}</div>`;
}
function wSnapAdd(i){
  const e = S.explains[i], r = e.r; e.added = e.added || {};
  const ticked = new Set([...document.querySelectorAll('.snap-tick input:checked')].map(x => x.dataset.k));
  let n = 0;
  (r.new_cards || []).forEach(c => { const k = norm(c.cy); if(!ticked.has(k) || e.added[k] || findWord(c.cy)) return;
    const id = 'A' + String(W.nextA++).padStart(4, '0'), type = TYPE_LABEL[c.type] ? c.type : 'noun';
    W.add.push({id, en: c.en || '', sense: c.sense || '', cy: c.cy, type, pos: /^to /i.test(c.en || '') ? 'verb' : TYPE_LABEL[type], g: c.g || '', pl: c.pl || '', n: c.n || '', s: c.s || '',
      exCy: c.exCy || '', exEn: c.exEn || '', notes: c.notes || '', hk: c.hook ? (c.hk || 'sound') : '', hook: c.hook || '', rev: true, status: 'CHECK', tags: 'snap'});
    e.added[k] = id; n++; });
  if(!n){ toast('Tick at least one new word'); return; }
  save(); wSave(); rebuildWords(); wBadge(); toast(`${n} word${n > 1 ? 's' : ''} added`); openExplain(i);
}
function wSnapNext(i, id){ W.pri = (W.pri || []).filter(x => x !== id).concat(id); wSave(); rebuildWords(); wBadge(); toast('Comes up in your next new words'); openExplain(i); }

/* ---------------- settings ---------------- */
function wSetCfg(ch){ Object.assign(W.cfg, ch); if('maxIvl' in ch) wCapIvls(); wSave(); rebuildWords(); wBadge(); if(document.querySelector('#home.on')) renderTab(); if(settingsWOpen()) wSettings(); }
const settingsWOpen = () => $('overlay').classList.contains('on') && !!$('sheet').querySelector('[data-wsettings]');
function wSettings(){
  const c = W.cfg, num = (f, lo, hi, stp) => `<div class="w-step"><button onclick="wSetCfg({${f}:Math.max(${lo},W.cfg.${f}-${stp})})">−</button><b>${c[f]}</b><button onclick="wSetCfg({${f}:Math.min(${hi},W.cfg.${f}+${stp})})">+</button></div>`;
  openSheet('Words settings', `<span data-wsettings></span>
  <div class="setrow"><b>New words a day</b><p>Your Anki setting is copied over when your Anki history is imported.</p>${num('newDay', 0, 60, 1)}</div>
  <div class="setrow"><b>Most reviews a day</b><p>A safety cap. Leave high unless reviews pile up.</p>${num('maxRev', 20, 999, 20)}</div>
  <div class="setrow"><b>Target: every word started by</b><input type="date" class="typein w-date" value="${esc(c.by)}" onchange="if(this.value)wSetCfg({by:this.value})"></div>
  <div class="setrow"><b>Longest gap between reviews</b><p>No word waits longer than this. Lowering it brings forward words already scheduled further out.</p><div class="w-seg">${[[30, '1 mo'], [60, '2 mo'], [90, '3 mo'], [180, '6 mo'], [36500, 'None']].map(([d, l]) => `<button class="${maxIvl() === d ? 'on' : ''}" onclick="wSetCfg({maxIvl:${d}})">${l}</button>`).join('')}</div></div>
  <div class="setrow"><b>How much to remember</b><p>Higher means more reviews. 90% is Anki's default.</p><div class="w-seg">${[0.85, 0.9, 0.95].map(r => `<button class="${c.ret === r ? 'on' : ''}" onclick="wSetCfg({ret:${r}})">${Math.round(r * 100)}%</button>`).join('')}</div></div>
  <div class="setrow"><b>Welsh → English cards</b><p>As in Anki: they start once every English → Welsh card has been introduced.</p><button class="btn ghost" onclick="wSetCfg({rev:!W.cfg.rev})">${c.rev ? 'On: tap to turn off' : 'Off: tap to turn on'}</button></div>
  <div class="setrow"><b>Keep both directions apart</b><p>Don't show a word's two cards on the same day.</p><button class="btn ghost" onclick="wSetCfg({bury:!W.cfg.bury})">${c.bury ? 'On: tap to turn off' : 'Off: tap to turn on'}</button></div>
  <div class="setrow"><b>Word list</b><p>Download every word, with your edits, as a spreadsheet file (TSV) for Claude or Excel.</p><button class="btn blue" onclick="wExportTsv()">Download word list</button></div>
  <div class="setrow"><b>Anki history</b><p>${W.anki ? `Imported ${esc(fmtWhen(W.ankiAt))}.` : 'Not imported yet. Once Claude has added it, it loads here by itself.'}${Array.isArray(c.w) ? ' Using your own FSRS settings from Anki.' : ' Using FSRS default settings.'}</p></div>
  <div class="setrow"><b>Reset word progress</b><button class="btn red" onclick="wResetAll()">Reset all word progress</button></div>
  <button class="btn ghost" onclick="closeSheet()">Back</button>`, 'Saved on this phone and in your GitHub backup.');
}
function wResetAll(){ if(confirm('Delete all word progress on this phone? Edits and added words are kept.')){ W.c = {}; W.log = []; W.day = {}; W.secs = {}; W.extra = {}; W.anki = null; wSave(); closeSheet(); renderTab(); } }
async function wExportTsv(){
  const cols = [['ID','id'],['English','en'],['Sense','sense'],['Welsh','cy'],['Type','type'],['Gender','g'],['Plural','pl'],['North','n'],['South','s'],['Example_CY','exCy'],['Example_EN','exEn'],['Notes','notes'],['Also_means','also'],['Topic','topic'],['Reverse','rev'],['Status','status'],['Tags','tags'],['Hook_kind','hk'],['Hook','hook']];
  const cell = v => String(v === true ? 'Y' : v === false || v == null ? '' : v).replace(/[\t\r\n]+/g, ' ');
  const text = cols.map(c => c[0]).join('\t') + '\n' + WORDS.map(w => cols.map(c => cell(w[c[1]])).join('\t')).join('\n') + '\n';
  const name = 'welsh-words-' + today() + '.tsv';
  try{ const file = new File([text], name, {type:'text/tab-separated-values'}); if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:name}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type:'text/tab-separated-values'})); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------------- Anki history (one-off) ---------------- */
// anki-history.json: {stamp, exported, cfg:{newDay, ret, w}, cards:{key:state}, log:[...]}.
// Anki's state wins for any card Anki had started; cards Anki never showed keep what this phone has.
function wApplyAnki(j){
  if(!j || !j.stamp || j.stamp === W.anki || !j.cards) return;
  let n = 0;
  Object.keys(j.cards).forEach(k => { const a = j.cards[k]; if(!a || a.st === 0) return; W.c[k] = Object.assign({step:0, sus:0}, a); n++; });
  if(Array.isArray(j.log)){ const have = new Set(W.log.map(e => e[0] + e[1])); W.log = j.log.filter(e => !have.has(e[0] + e[1])).concat(W.log).sort((a, b) => a[0] - b[0]).slice(-WLOG_MAX); }
  if(j.cfg){ const g = j.cfg;
    if(g.newDay >= 0) W.cfg.newDay = g.newDay; if(g.maxRev) W.cfg.maxRev = g.maxRev; if(g.ret) W.cfg.ret = g.ret;
    if(Array.isArray(g.w) && g.w.length === 21) W.cfg.w = g.w;
    if(Array.isArray(g.steps) && g.steps.length) W.cfg.steps = g.steps; if(Array.isArray(g.relearn) && g.relearn.length) W.cfg.relearn = g.relearn; }
  // Today's Anki answers count towards today's limits here too.
  if(j.day) Object.keys(j.day).forEach(k => { const a = j.day[k], b = W.day[k] || {n:0, r:0, ok:0}; W.day[k] = {n:Math.max(a.n|0, b.n), r:Math.max(a.r|0, b.r), ok:Math.max(a.ok|0, b.ok)}; });
  W.anki = j.stamp; W.ankiAt = new Date().toISOString(); wSave(); wCapIvls(); rebuildWords();
  setTimeout(() => toast(`Anki history imported: ${n} cards`), 900);
}

/* ---------------- boot ---------------- */
function wLoadVocab(){
  timed('vocab.json', {cache:'no-cache'}).then(r => { if(!r.ok) throw 0; return r.json(); }).then(d => {
    if(!d || !Array.isArray(d.cards)) throw 0; V = d; rebuildWords();
    return timed('anki-history.json', {cache:'no-cache'}).then(r => r.ok ? r.json() : null).then(wApplyAnki).catch(() => {});
  }).then(() => { rebuildWords(); if(typeof gifAdopt === 'function'){ gifAdopt(); gifArrived(); } wBadge(); if(document.querySelector('#home.on') && ['today', 'words', 'progress'].includes(TAB)) renderTab(); if(typeof tPrefetch === 'function') tPrefetch(); })
    .catch(() => { const el = $('tab-words'); if(el && TAB === 'words') el.innerHTML = '<p style="text-align:center;margin-top:40px">Could not load the words.</p><button class="btn" onclick="wLoadVocab()">Try again</button>'; });
}
function wBadge(){ try{ const b = document.querySelector('#nav button[data-tab="words"]'); if(!b || !V) return; const q = counts(), n = q.fresh.length + q.learn.length + q.rev.length; b.dataset.badge = n ? (n > 99 ? '99+' : n) : ''; }catch(e){} }
document.body.insertAdjacentHTML('beforeend', `<section class="screen" id="wreview">
  <div class="lbar w-bar-top"><button class="iconbtn" onclick="wQuit()" aria-label="Stop">${icon('x')}</button><div class="w-counts" id="wcounts"></div>
  <button class="iconbtn" id="wundo" onclick="wUndo()" aria-label="Undo">${icon('undo')}</button><button class="iconbtn" onclick="wEditCur()" aria-label="Edit this word">${icon('pencil')}</button></div>
  <div class="w-body" id="wbody"></div><div class="w-foot" id="wfoot"></div></section>`);
document.addEventListener('visibilitychange', () => { if(!WR) return; if(document.hidden) WR._h = performance.now(); else if(WR._h){ WR.hid += performance.now() - WR._h; WR._h = 0; } });
document.addEventListener('keydown', e => { if(!WR || !document.getElementById('wreview').classList.contains('on') || $('overlay').classList.contains('on')) return;
  if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); if(!WR.flipped) wFlip(); else wAnswer(3); }
  else if(WR.flipped && '1234'.includes(e.key)) wAnswer(+e.key);
  else if(e.key === 'z' && (e.metaKey || e.ctrlKey)) wUndo(); });
// Roll the day over at 4am if the app is left open overnight.
setInterval(() => { if(!WR && ['today', 'words'].includes(TAB) && document.querySelector('#home.on') && !$('overlay').classList.contains('on') && !WQ) renderTab(); wBadge(); }, 5 * 60e3);
wCapIvls();
wLoadVocab();

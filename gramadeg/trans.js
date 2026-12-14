/* Cymraeg · Translation (Dec 2026).
   A daily ~100-word Welsh passage, written live by Claude (Peter's Snap key) from the words he has started.
   About 90% of the content words are his, deliberately in changed forms (mutated, conjugated, plural).
   He dictates his English with the iPhone keyboard mic; Claude marks it sentence by sentence on meaning,
   and missed words link back to Words. State: localStorage 'cymraeg-trans', included in backups as "trans". */
const TKEY = 'cymraeg-trans', TCOL = '#6B4FA8';
let TX = tLoad(), TS = null, TGEN = null;   // TS = the session on screen, TGEN = a passage being written
function tBlank(){ return {stock: [], used: [], log: [], secs: {}, topics: []}; }
function tClean(d){
  const b = tBlank(); if(!d || typeof d !== 'object' || Array.isArray(d)) return b;
  // Spares waiting to be read (older saves held just one, as "next").
  b.stock = (Array.isArray(d.stock) ? d.stock : d.next ? [d.next] : []).filter(p => p && p.v === 2 && Array.isArray(p.sentences));
  if(d.fixed) b.fixed = 1;
  if(Array.isArray(d.used)) b.used = d.used.filter(x => typeof x === 'string').slice(-200);
  if(Array.isArray(d.log)) b.log = d.log.filter(x => x && x.at).slice(-200);
  if(d.secs && typeof d.secs === 'object') b.secs = d.secs;
  if(Array.isArray(d.topics)) b.topics = d.topics.filter(x => typeof x === 'string').slice(-30);
  if(typeof d.voice === 'string') b.voice = d.voice;
  if(d.err && typeof d.err === 'object') b.err = d.err;
  return b;
}
function tLoad(){ try{ return tClean(JSON.parse(localStorage.getItem(TKEY))); }catch(e){ return tBlank(); } }
function tSave(){ try{ localStorage.setItem(TKEY, JSON.stringify(TX)); }catch(e){} }
const tSecs = day => (TX.secs && TX.secs[day]) || 0;
const tToday = () => TX.log.filter(x => x.day === today());

/* ---------------- which words he knows ---------------- */
function tKnown(){ return (typeof WORDS !== 'undefined' ? WORDS : []).filter(w => w.status !== 'Dropped' && cs(w.id + ':f').st > 0); }
function tWordLine(w){ return `${w.id} ${w.cy}${w.n ? ' ~ ' + w.n : ''}${w.s ? ' ~ ' + w.s : ''} = ${w.en}${w.sense ? ' (' + w.sense + ')' : ''}`; }

/* ---------------- writing a passage ---------------- */
const T_PROOF = `You are a meticulous Welsh proofreader. You are given a passage written for a learner (Sylfaen to Canolradd), its translation and its word list, plus the VOICE it should be in. Check every sentence for: soft, nasal and aspirate mutations; gender and agreement; verb forms and tense; bod constructions; preposition forms; and anything a fluent speaker would find unnatural or translated from English. Correct what is wrong or awkward. Change nothing that is already right, keep the variety of sentence shapes and the new (unknown) words, and keep the translation and word list in step with the Welsh. Return the whole passage, changed or not, by calling the passage tool.`;
const T_WRITE = `You write Welsh reading passages for Peter, an adult learner between Sylfaen and Canolradd level who is working towards the Canolradd exam. He reads the Welsh and dictates an English translation, so the passage is recognition practice.

Rules:
- About 100 words of Welsh (90 to 115), 7 to 10 sentences, one coherent piece: a short story, a diary entry, a message or email, a short conversation, or a light local-news item about everyday life. Vary topics and formats.
- Register: natural, standard modern Welsh as heard on Radio Cymru or read in a learners' magazine. Not formal or literary, and not slangy or full of English.
- VOICE (given below) says whether this passage is in southern Welsh, northern Welsh, or a conversation between a southern and a northern speaker. Keep each speaker consistent: a southern speaker uses forms like gyda fi, moyn, nawr, mas, mam-gu, o'n i; a northern speaker uses gen i, isio, rŵan, allan, nain, ro'n i, efo.
- Spelling: standard written forms with the everyday contractions learners see in course books (dw i, mae'n, i'r, o'r); no phonetic dialect spellings.
- Vocabulary: about 90% of the content words (nouns, verbs, adjectives, adverbs) come from KNOWN, in any form. About 10% (roughly 5 to 8 words) must deliberately be words NOT in KNOWN, that he can work out from context. Do not write a passage made only of KNOWN words. Function words (articles, pronouns, prepositions, conjunctions, forms of bod, particles, numbers) do not count.
- Use known words in changed forms on purpose: soft, nasal and aspirate mutations, plurals, conjugated and short-form verbs, contractions ('n, i'r, o'r, mae'n), adjectives after feminine nouns. Recognising known words in disguise is the point.
- Include several FOCUS words if you can.
- Vary the sentences. No two in a row may start the same way or have the same shape, and no more than three may be a simple main clause. Across the passage use at least five of: a question; a negative; a clause with pan, os, tra, achos or er; a relative clause (sy, a, lle); rhaid i / cyn i / ar ôl i; a conditional (baswn, byddwn, taswn); an indirect statement (bod, fod); a comparative; a command. Vary sentence length, from about 4 words to about 20.
- The piece should have a point: something happens, changes or is revealed. Avoid a list of routine actions.
- Grammar up to Canolradd level: present, short-form past, imperfect, future, conditional, perfect, possessives, prepositions with pronouns.
- Accuracy matters most. Only write Welsh you are confident is correct.

Give each sentence a natural British English translation. Then list every content word in order of appearance (skip function words): the form as written, its dictionary headword, its KNOWN id if it is in KNOWN (otherwise an empty string), the English, and a short note on how the written form differs from the headword (the mutation and what triggers it, a plural, a verb form), or an empty string if it is unchanged.

Always reply by calling the passage tool.`;
const T_TOOL = {name: 'passage', description: 'Return the Welsh passage.', input_schema: {type: 'object', properties: {
  title: {type: 'string', description: 'A short Welsh title.'},
  title_en: {type: 'string', description: 'The title in English.'},
  topic: {type: 'string', description: 'Two or three English words naming the topic, e.g. "dentist visit".'},
  sentences: {type: 'array', items: {type: 'object', properties: {cy: {type: 'string'}, en: {type: 'string'}}, required: ['cy', 'en']}},
  words: {type: 'array', items: {type: 'object', properties: {
    seen: {type: 'string', description: 'The word as written in the passage.'},
    cy: {type: 'string', description: 'Dictionary headword (unmutated; verbs as the verb-noun).'},
    id: {type: 'string', description: 'The KNOWN id (e.g. V0123), or an empty string if not in KNOWN.'},
    en: {type: 'string'}, note: {type: 'string'}}, required: ['seen', 'cy', 'id', 'en', 'note']}}},
  required: ['title', 'title_en', 'topic', 'sentences', 'words']}};
// Only count a word as his if the id is one he has started AND its headword really matches (guards against a wrong id).
const tForms = w => [w.cy, w.n, w.s].filter(Boolean).flatMap(x => String(x).split('/')).map(norm);
function tCheckIds(p){
  const known = new Map(tKnown().map(w => [w.id, w]));
  (p.words || []).forEach(x => { if(!x) return; const w = x.id && (known.get(x.id) || (typeof wordOf === 'function' && wordOf(x.id)));
    if(x.id && (!w || !tForms(w).includes(norm(x.cy)))) x.id = ''; });
  return p;
}
function tCoverage(p){
  const known = new Set(tKnown().map(w => w.id)), ws = (p.words || []).filter(w => w && w.cy);
  if(!ws.length) return 0;
  return ws.filter(w => w.id && known.has(w.id)).length / ws.length;
}
async function tWrite(){
  const known = tKnown();
  if(known.length < 60) throw new Error('Translation needs at least 60 started words. Keep going with Words first.');
  const focus = known.slice().sort((a, b) => (cs(b.id + ':f').last || 0) - (cs(a.id + ':f').last || 0)).slice(0, 30);
  const VOICES = ['southern', 'northern', 'a conversation between a southern and a northern speaker'];
  const voice = VOICES[(VOICES.indexOf(TX.voice) + 1) % VOICES.length];
  const user = `VOICE: ${voice}\n\nKNOWN (${known.length} words; id headword ~ other forms = English):\n${known.map(tWordLine).join('\n')}\n\nFOCUS (recently practised): ${focus.map(w => w.cy).join(', ')}\n\nRecent topics to avoid: ${TX.topics.slice(-12).join('; ') || 'none yet'}\n\nWrite today's passage.`;
  // Draft (a second go if the share of known words is well off 90%), then proofread. Opus at high effort.
  const ask = async (system, content) => {
    const j = await aiCall({max_tokens: 20000, output_config: {effort: 'high'}, system, tools: [T_TOOL], tool_choice: {type: 'auto'}, messages: [{role: 'user', content}]}, {prefer: /opus/i, cap: 600000});
    const t = (j.content || []).find(c => c.type === 'tool_use');
    if(!t || !t.input || !Array.isArray(t.input.sentences) || !t.input.sentences.length) return null;
    const p = tCheckIds(Object.assign(t.input, {voice, v: 2, made: new Date().toISOString()})); p.cov = tCoverage(p);
    return p;
  };
  const off = p => Math.abs(p.cov - 0.9);
  let best = null, note = '';
  for(let n = 0; n < 2; n++){
    let p; try{ p = await ask(T_WRITE, user + note); } catch(e){ if(best) break; throw e; }
    if(!p) continue;
    if(!best || off(p) < off(best)) best = p;
    if(off(p) <= 0.06) break;
    note = `\n\nYour last draft had ${Math.round(p.cov * 100)}% of its content words from KNOWN. Aim for 90%: use ${p.cov > 0.9 ? 'more' : 'fewer'} new words.`;
  }
  if(!best) throw new Error('Could not write a passage. Try again.');
  try{
    const {title, title_en, topic, sentences, words} = best;
    const p = await ask(T_PROOF, `VOICE: ${voice}\n\nKNOWN ids:\n${known.map(w => `${w.id} ${w.cy}`).join('\n')}\n\nPASSAGE:\n${JSON.stringify({title, title_en, topic, sentences, words})}`);
    if(p && p.sentences.length >= sentences.length - 1 && (p.words || []).length) best = p;
  }catch(e){}   // proofreading failed: keep the draft
  TX.voice = best.voice; tSave();
  return best;
}
// Keep one passage ready in the background so Start is instant. Tried when the app opens, as soon as the
// words have loaded, whenever the app comes back to the front, after a Words session, and when the phone is
// back online. If writing fails it retries (30 s, 2 min, 5 min, then every 10 min while the app is open).
let T_RETRY = null, T_FAILS = 0;
async function tPrefetch(){
  if(typeof V === 'undefined' || !V || tKnown().length < 60) return;
  if(navigator.onLine === false || document.hidden){ tRetryLater(); return; }
  await tPull();   // ready-written ones first: they cost nothing
  if(TX.stock.length >= T_SPARES || TGEN || !aiKey() || document.hidden) return;
  clearTimeout(T_RETRY); T_RETRY = null;
  let ok = false;
  TGEN = tWrite().then(p => { TX.stock.push(p); TX.err = null; T_FAILS = 0; ok = true; tSave(); })
    .catch(e => { T_FAILS++; TX.err = {msg: String((e && e.message) || 'Could not write a passage'), at: new Date().toISOString()}; tSave(); tRetryLater(); })
    .finally(() => { TGEN = null; tRefreshCard(); if(ok) setTimeout(tPrefetch, 2000); });
  tRefreshCard();
}
function tRetryLater(){ if(T_RETRY) return; const wait = [30, 120, 300][T_FAILS - 1] || (T_FAILS ? 600 : 30); T_RETRY = setTimeout(() => { T_RETRY = null; tPrefetch(); }, wait * 1000); }
function tRefreshCard(){ if(typeof TAB !== 'undefined' && TAB === 'today' && document.querySelector('#home.on')) renderTab(); }

/* ---------------- ready-written spares ---------------- */
// A weekly Claude task writes passages into the private backup repo (cymraeg/passages.json). The phone only
// reads that file, and remembers what it has used. tools/passages.py is the other half.
let T_PULL = null;
function tPull(){
  if(T_PULL) return T_PULL;
  const g = typeof ghCfg === 'function' ? ghCfg() : {};
  if(!g.tok || !g.repo || typeof V === 'undefined' || !V || navigator.onLine === false) return Promise.resolve();
  T_PULL = timed(`https://api.github.com/repos/${g.repo}/contents/cymraeg/passages.json`, {headers: {'Authorization': 'Bearer ' + g.tok, 'Accept': 'application/vnd.github.raw+json'}, cache: 'no-store'}, 20000)
    .then(r => r.ok ? r.json() : null).then(d => {
      const have = new Set(TX.used.concat(TX.stock.map(p => p.id))); let n = 0;
      ((d && d.passages) || []).forEach(p => {
        if(!p || !p.id || have.has(p.id) || !Array.isArray(p.sentences) || !p.sentences.length) return;
        const q = tCheckIds(Object.assign({}, p, {v: 2, batch: true})); q.cov = tCoverage(q); TX.stock.push(q); n++; });
      if(n){ TX.err = null; tSave(); tRefreshCard(); }
    }).catch(() => {}).finally(() => { T_PULL = null; });
  return T_PULL;
}
function tTake(){
  const p = TX.stock.shift(); if(!p) return null;
  if(p.id) TX.used = TX.used.concat(p.id).slice(-200);
  tSave(); return p;
}
const T_SPARES = 3;

/* ---------------- Today card ---------------- */
function transToday(){
  const done = tToday(), last = done[done.length - 1], mins = Math.round(tSecs(today()) / 60);
  let line, btn;
  if(!aiKey()){ line = 'Uses your Snap key. Set it up in Settings first.'; btn = `<button class="btn ghost" onclick="openSettings()">Open Settings</button>`; }
  else if(typeof V === 'undefined' || !V){ line = 'Loading your words…'; btn = ''; }
  else if(tKnown().length < 60){ line = `Starts once you've begun 60 words (${tKnown().length} so far).`; btn = ''; }
  else if(last){ line = `Done today · ${last.score}%${mins ? ` · ${mins} min` : ''}`; btn = `<button class="btn ghost" onclick="tStart()">${icon('play')}Another passage</button>`; }
  else { const nx = TX.stock[0];
    line = nx ? `Ready: ${esc(nx.title_en || nx.title)} · ${TX.stock.length} waiting`
      : TGEN ? 'Preparing today\'s passage in the background (a few minutes)…'
      : TX.err ? `Couldn't prepare a passage yet (${esc(TX.err.msg)}). It will keep trying, or tap Start.` : 'About 100 words from your vocab · ~10 min';
    btn = `<button class="btn" style="background:${TCOL}" onclick="tStart()">${icon('play')}Start translation</button>`; }
  const ringFrac = last ? 1 : 0;
  return `<div class="hub-card t"><div class="hc-top"><div class="hc-ring">${ring(ringFrac, TCOL, 54, 6)}<b>${last ? icon('check') : icon('quote')}</b></div>
    <div><h3>Translation</h3><p>${line}</p></div></div>${btn}</div>`;
}

/* ---------------- the session ---------------- */
async function tStart(){
  if(!aiKey()){ openSettings(); return; }
  $('trans').classList.remove('writing'); show('trans'); try{ history.pushState({layer: 'trans'}, ''); }catch(e){}
  TS = {p: null, txt: '', res: null, t0: performance.now(), hid: 0, counted: 0};
  tTick();
  if(TX.stock.length){ TS.p = tTake(); tDraw(); tPrefetch(); return; }
  $('tbody').innerHTML = `<div class="xload"><div class="spin"></div><p>Writing and proofreading a passage…</p><p class="w-dim">Takes a few minutes. Keep the screen on.</p></div>`; $('tfoot').innerHTML = '';
  const me = TS;
  try{ await tPull();
    if(!TX.stock.length && TGEN) await TGEN;
    let p = TX.stock.length ? null : await tWrite();
    if(TS !== me){ if(p){ TX.stock.push(p); tSave(); } return; }   // he left while it was being written: keep it for next time
    TS.p = p || tTake(); TX.err = null; tSave(); tDraw(); tPrefetch(); }
  catch(err){ if(TS !== me) return; $('tbody').innerHTML = `<div class="xload"><p>${esc(err.message || 'Something went wrong')}</p></div>`; $('tfoot').innerHTML = `<button class="btn" style="background:${TCOL}" onclick="tStart()">Try again</button><button class="btn ghost" onclick="tLeave()">Back</button>`; }
}
function tPassageHtml(p, marked){
  return `<div class="t-pass"><div class="t-title">${esc(p.title)}</div>${p.sentences.map((s, i) => `<span class="t-s${marked ? ' v-' + ((marked[i] || {}).verdict || 'none') : ''}">${esc(s.cy)}</span>`).join(' ')}</div>`;
}
// One box per sentence, directly under the Welsh (side by side in landscape), so both stay in view and are easy to edit.
function tDraw(){
  LAST_ACT = Date.now();
  const p = TS.p; TS.parts = TS.parts || p.sentences.map(() => '');
  $('tbody').innerHTML = `<div class="qkicker" style="color:${TCOL}">${icon('quote')} Translation · ${Math.round((p.cov || 0) * 100)}% your words</div>
    <div class="t-title">${esc(p.title)}</div>
    ${p.sentences.map((s, i) => `<div class="t-item"><div class="t-cy"><i>${i + 1}</i>${esc(s.cy)}</div>
      <div class="t-ans"><textarea class="typein t-box" data-i="${i}" rows="2" placeholder="Your English" autocapitalize="sentences">${esc(TS.parts[i])}</textarea>
      <button class="t-mic" data-i="${i}" aria-label="Record sentence ${i + 1}">🎤</button></div></div>`).join('')}`;
  $('tbody').querySelectorAll('.t-box').forEach(el => {
    tGrow(el);
    el.addEventListener('input', () => tSet(+el.dataset.i, el.value));
    el.addEventListener('focus', () => setTimeout(() => el.closest('.t-item').scrollIntoView({block: 'nearest'}), 350));
  });
  $('tbody').querySelectorAll('.t-mic').forEach(btn => btn.addEventListener('click', () => tMic(+btn.dataset.i, btn)));
  $('trans').classList.add('writing'); tFit();
  $('tfoot').innerHTML = `<button class="btn" style="background:${TCOL}" onclick="tMark()">Mark it</button>`;
}
function tGrow(el){ el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }
function tSet(i, v){ TS.parts[i] = v; TS.txt = TS.parts.some(x => x.trim()) ? TS.parts.map((x, n) => `${n + 1}. ${x.trim()}`).join('\n') : ''; }
/* ---------------- dictation: record here, transcribe with Groq's Whisper ---------------- */
// iOS refuses its own speech recognition to home-screen apps but allows recording. The key stays on this
// phone (not in backups) and only the recording of his English is sent.
const TGKEY = 'cymraeg-groq';
const tGroqKey = () => { try{ return localStorage.getItem(TGKEY) || ''; }catch(e){ return ''; } };
let TREC = null, TBUSY = 0;
function tKeySheet(msg){
  openSheet('Dictation key', `${msg ? `<p><b>${esc(msg)}</b></p>` : ''}<p>Free, no card needed. Once only:</p>
    <ol><li>Open <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> and sign up (Google sign-in works).</li>
    <li>Tap <b>Create API Key</b>, name it Cymraeg, then copy it.</li><li>Come back and paste it here.</li></ol>
    <input id="tgk" class="typein" placeholder="gsk_…" autocapitalize="off" autocorrect="off" spellcheck="false">
    <button class="btn blue" style="margin-top:12px" onclick="tKeySave()">Save key</button><button class="btn ghost" onclick="closeSheet()">Cancel</button>`);
}
function tKeySave(){
  const k = $('tgk').value.trim(); if(!/^gsk_\w{20,}$/.test(k)){ toast('That does not look like a Groq key (starts gsk_)'); return; }
  try{ localStorage.setItem(TGKEY, k); }catch(e){ toast('Could not save on this phone'); return; }
  closeSheet(); toast('Saved. Tap a mic to record.');
}
function tNote(btn, text){
  const item = btn.closest('.t-item'); let n = item.querySelector('.t-note');
  if(!text){ if(n) n.remove(); return; }
  if(!n) n = item.appendChild(Object.assign(document.createElement('div'), {className: 't-note'}));
  n.textContent = text;
}
// keep = false throws the recording away (leaving or marking).
function tMicStop(keep){
  const r = TREC; if(!r) return; r.keep = keep !== false;
  if(r.rec && r.rec.state !== 'inactive') r.rec.stop(); else r.end();
}
async function tMic(i, btn){
  if(TREC){ const same = TREC.btn === btn; tMicStop(); if(same) return; }
  if(!tGroqKey()){ tKeySheet(); return; }
  if(!navigator.mediaDevices || !window.MediaRecorder){ tNote(btn, 'This phone cannot record here. Use the keyboard mic.'); return; }
  const me = TS, chunks = [], r = {btn, keep: true};
  r.end = () => { clearTimeout(r.max); clearInterval(r.beat); btn.classList.remove('on'); btn.textContent = '🎤'; if(TREC === r) TREC = null; if(r.stream) r.stream.getTracks().forEach(x => x.stop()); };
  TREC = r;
  if(document.activeElement) document.activeElement.blur();
  tNote(btn, 'Starting…');
  try{
    r.stream = await navigator.mediaDevices.getUserMedia({audio: true});
    if(TREC !== r){ r.stream.getTracks().forEach(x => x.stop()); tNote(btn, ''); return; }   // stopped before it started
    r.rec = new MediaRecorder(r.stream);
    r.rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
    r.rec.onstop = () => { r.end(); if(r.keep && TS === me) tHear(i, btn, new Blob(chunks, {type: r.rec.mimeType || 'audio/mp4'})); else tNote(btn, ''); };
    r.rec.start();
  }catch(e){ r.end(); tNote(btn, e && e.name === 'NotAllowedError' ? 'Microphone not allowed. Say yes when the phone asks, or check Settings.' : 'Could not start recording. Use the keyboard mic.'); return; }
  btn.classList.add('on'); btn.textContent = '■'; tNote(btn, 'Recording. Tap ■ when done.');
  r.beat = setInterval(() => { LAST_ACT = Date.now(); }, 5000); LAST_ACT = Date.now();
  r.max = setTimeout(() => tMicStop(), 60000);
}
async function tHear(i, btn, blob){
  const me = TS;
  if(blob.size < 1000){ tNote(btn, 'Nothing recorded. Try again.'); return; }
  const f = new FormData();
  f.append('file', blob, /webm/.test(blob.type) ? 'a.webm' : /ogg/.test(blob.type) ? 'a.ogg' : 'a.m4a');
  f.append('model', 'whisper-large-v3'); f.append('language', 'en'); f.append('temperature', '0');
  tNote(btn, 'Writing it out…'); TBUSY++;
  try{
    const r = await timed('https://api.groq.com/openai/v1/audio/transcriptions', {method: 'POST', headers: {'Authorization': 'Bearer ' + tGroqKey()}, body: f}, 30000);
    if(r.status === 401){ try{ localStorage.removeItem(TGKEY); }catch(e){} tNote(btn, 'Key refused.'); tKeySheet('Groq did not accept that key.'); return; }
    if(r.status === 429){ tNote(btn, 'Free limit reached for now. Use the keyboard mic.'); return; }
    if(!r.ok) throw new Error('error ' + r.status);
    const said = String((await r.json()).text || '').trim();
    if(TS !== me) return;
    if(!said){ tNote(btn, 'Heard nothing. Try again.'); return; }
    const el = $('tbody').querySelector(`.t-box[data-i="${i}"]`); if(!el) return;
    el.value = (el.value.trim() ? el.value.trim() + ' ' : '') + said; tSet(i, el.value); tGrow(el); tNote(btn, ''); LAST_ACT = Date.now();
  }catch(e){ tNote(btn, `Could not transcribe (${e.name === 'AbortError' ? 'took too long' : e.message}).`); }
  finally{ TBUSY--; }
}

const T_MARK = `You mark Peter's English translation of a Welsh passage. He is an adult learner between Sylfaen and Canolradd. He dictated his English, so ignore punctuation, capitals, filler words and slips that are clearly the phone mishearing English.

Mark meaning, not style: any natural English that carries the same meaning is right, and close paraphrase is fine. What matters: who is doing what, tense and time, negatives and questions, numbers, and the meaning of each content word.

For each Welsh sentence give a verdict: "right" (meaning fully there), "mostly" (one small slip), "wrong" (a key meaning missed or changed) or "missing" (he skipped it). Quote the part of his English that matches it, and say in a few words what he missed (empty if right). Then list the passage words he got wrong or left out, using the forms and ids from the word list, with a short reason. Score out of 100 for meaning overall. One-sentence summary, encouraging but honest. British English.

Always reply by calling the mark tool.`;
const T_MTOOL = {name: 'mark', description: 'Return the marking.', input_schema: {type: 'object', properties: {
  score: {type: 'integer', minimum: 0, maximum: 100},
  summary: {type: 'string'},
  sentences: {type: 'array', items: {type: 'object', properties: {n: {type: 'integer', description: 'Sentence number, from 1.'},
    verdict: {type: 'string', enum: ['right', 'mostly', 'wrong', 'missing']}, his: {type: 'string'}, fix: {type: 'string'}}, required: ['n', 'verdict', 'his', 'fix']}},
  missed: {type: 'array', items: {type: 'object', properties: {seen: {type: 'string'}, cy: {type: 'string'}, id: {type: 'string', description: 'Id from the word list, or an empty string.'}, why: {type: 'string'}}, required: ['seen', 'cy', 'id', 'why']}}},
  required: ['score', 'summary', 'sentences', 'missed']}};
async function tMark(){
  if(TREC || TBUSY){ tMicStop(); toast('Just finishing your recording. Tap Mark it again.'); return; }
  const txt = (TS.txt || '').trim();
  if((TS.parts || []).join(' ').trim().split(/\s+/).length < 8){ toast('Say or type your English translation first'); return; }
  const p = TS.p, body = `PASSAGE (numbered, with a reference translation):\n${p.sentences.map((s, i) => `${i + 1}. ${s.cy}\n   ${s.en}`).join('\n')}\n\nWORDS:\n${(p.words || []).map(w => `${w.seen} = ${w.cy} (${w.id || 'new'}) ${w.en}`).join('\n')}\n\nPETER'S TRANSLATION (numbered to match; a blank number means he skipped it):\n${txt}`;
  $('tfoot').innerHTML = `<button class="btn" style="background:${TCOL}" disabled>Marking…</button>`;
  try{
    const j = await aiCall({max_tokens: 8000, output_config: {effort: 'low'}, system: T_MARK, tools: [T_MTOOL], tool_choice: {type: 'auto'}, messages: [{role: 'user', content: body}]}, {prefer: /opus/i});
    const t = (j.content || []).find(c => c.type === 'tool_use'); if(!t || !t.input) throw new Error('The marking did not come back. Try again.');
    if(!TS || TS.p !== p) return;   // he left while it was marking
    TS.res = t.input; tCount();
    const byN = {}; (TS.res.sentences || []).forEach(s => byN[s.n - 1] = s);
    TS.byN = byN;
    TX.log.push({at: new Date().toISOString(), day: today(), title: p.title_en || p.title, topic: p.topic, score: Math.max(0, Math.min(100, TS.res.score | 0)),
      cov: p.cov, secs: Math.round(TS.counted), missed: (TS.res.missed || []).map(m => m.id).filter(Boolean)});
    TX.topics.push(p.topic || p.title); TX.topics = TX.topics.slice(-30); TX.log = TX.log.slice(-200); tSave();
    try{ cloudSave(); }catch(e){}
    tResults();
  }catch(err){ if(!TS) return; toast(err.message || 'Marking failed'); $('tfoot').innerHTML = `<button class="btn" style="background:${TCOL}" onclick="tMark()">Mark it</button>`; }
}
const T_VERD = {right: 'Right', mostly: 'Nearly', wrong: 'Missed', missing: 'Skipped'};
function tResults(){
  $('trans').classList.remove('writing');
  const p = TS.p, r = TS.res, byN = TS.byN, known = new Set(tKnown().map(w => w.id));
  const recent = TX.log.slice(-6, -1).map(x => x.score);
  const missed = (r.missed || []).map((m, i) => { const w = m.id && typeof wordOf === 'function' ? wordOf(m.id) : null, k = w && known.has(w.id);
    const c = w ? cs(w.id + ':f') : null;
    const act = !w ? '<span class="w-st">new word</span>'
      : k ? (c.st === 2 ? `<button class="w-st n" onclick="tReview('${w.id}',this)">review today</button>` : '<span class="w-st">learning</span>')
      : `<button class="w-st n" onclick="tNext('${w.id}',this)">learn next</button>`;
    return `<div class="snap-w"><div><b>${esc(m.seen)}</b>${norm(m.seen) !== norm(m.cy) ? ` <i>→ ${esc(m.cy)}</i>` : ''}${w ? ` · ${esc(w.en)}` : ''}<small>${esc(m.why)}</small></div>${act}</div>`; }).join('');
  $('tbody').innerHTML = `<div class="t-score"><b>${r.score}%</b><span>${esc(r.summary)}</span>${recent.length ? `<small>Last few: ${recent.join(' · ')}</small>` : ''}</div>
    ${p.sentences.map((s, i) => { const m = byN[i] || {verdict: 'missing', his: '', fix: ''};
      return `<div class="t-row v-${esc(m.verdict)}"><div class="t-v">${T_VERD[m.verdict] || ''}</div><div class="t-cy">${esc(s.cy)}</div>
        ${m.his ? `<div class="t-his"><span>You</span>${esc(m.his)}</div>` : ''}${m.fix ? `<div class="t-fix">${esc(m.fix)}</div>` : ''}
        <div class="t-en"><span>Model</span>${esc(s.en)}</div></div>`; }).join('')}
    ${missed ? `<div class="sec-h">Words to look at</div><div class="card">${missed}</div>` : ''}
    <details class="acc t-all"><summary><b>Every word in the passage</b><span class="chev">${icon('chev')}</span></summary><div class="body">
      ${(p.words || []).map(w => `<div class="snap-w"><div><b>${esc(w.seen)}</b>${norm(w.seen) !== norm(w.cy) ? ` <i>→ ${esc(w.cy)}</i>` : ''} · ${esc(w.en)}${w.note ? `<small>${esc(w.note)}</small>` : ''}</div>${w.id && known.has(w.id) ? '<span class="w-st">yours</span>' : '<span class="w-st n">new</span>'}</div>`).join('')}</div></details>`;
  $('tbody').insertAdjacentHTML('beforeend', `<button class="btn ghost" style="margin-top:12px" onclick="tFlag()">${icon('flag')}Flag odd Welsh in this passage</button>`);
  $('tfoot').innerHTML = `<button class="btn" style="background:${TCOL}" onclick="tLeave()">Done</button>`;
  window.scrollTo(0, 0); $('tbody').scrollTop = 0;
}
// Written live, so not checked in advance: flags go into the same list as grammar flags (Settings → Flagged questions → Copy).
function tFlag(){ if(!TS || !TS.p) return; const note = prompt('What looks wrong? (optional)', ''); if(note === null) return;
  S.flags.push({id: 'Translation: ' + (TS.p.title_en || TS.p.title), note: (note.trim() ? note.trim() + ' | ' : '') + 'Passage: ' + TS.p.sentences.map(s => s.cy).join(' '), given: '', at: today()}); save(); toast('Flagged – copy it from Settings'); }
function tReview(id, el){ const k = id + ':f', c = W.c[k]; if(c && c.st === 2){ c.due = dnum(); wSave(); rebuildWords(); wBadge(); } el.outerHTML = '<span class="w-st">in today\'s reviews</span>'; }
function tNext(id, el){ W.pri = (W.pri || []).filter(x => x !== id).concat(id); wSave(); rebuildWords(); wBadge(); el.outerHTML = '<span class="w-st">learning next</span>'; }

/* ---------------- time on task (only while on screen and visible) ---------------- */
// Time counts only while a passage is on screen and he is doing something: not while one is being written,
// and not after 90 seconds without a touch, a key or dictated words.
const T_IDLE = 90000;
function tCount(){ if(TS) tSave(); }
let T_TICK = null;
function tTick(){ clearInterval(T_TICK); T_TICK = setInterval(() => { if(!TS || !$('trans').classList.contains('on')){ clearInterval(T_TICK); return; }
  if(!TS.p || document.hidden || Date.now() - LAST_ACT > T_IDLE) return;
  TS.counted++; const d = today(); TX.secs[d] = (TX.secs[d] || 0) + 1; if(TS.counted % 10 === 0) tSave();
  const m = Math.floor(TS.counted / 60), s = Math.floor(TS.counted % 60); $('ttimer').textContent = m + ':' + String(s).padStart(2, '0'); }, 1000); }
addEventListener('scroll', () => { if(TS) LAST_ACT = Date.now(); }, {capture: true, passive: true});
// Before 13 Dec the clock ran while passages were being written and while the app sat idle: put that day right once.
(() => { const d = '2026-12-13'; if(TX.fixed || !TX.secs[d]) return;
  const logged = TX.log.filter(x => x.day === d).reduce((n, x) => n + (x.secs || 0), 0);
  TX.secs[d] = Math.min(TX.secs[d], logged); TX.fixed = 1; tSave(); })();
// While the iPhone keyboard is up, shrink the screen to what is actually visible so the passage stays on show.
function tFit(){
  const el = $('trans'), vv = window.visualViewport; if(!el || !vv) return;
  const kb = el.classList.contains('writing') && el.classList.contains('on') && window.innerHeight - vv.height > 120;
  el.classList.toggle('kb', kb);
  el.style.height = kb ? vv.height + 'px' : ''; el.style.top = kb ? vv.offsetTop + 'px' : '';
}
if(window.visualViewport){ visualViewport.addEventListener('resize', tFit); visualViewport.addEventListener('scroll', tFit); }
function tLeave(){
  tMicStop(false);
  try{ cloudSave(); }catch(e){}
  if(TS && !TS.res && TS.txt && !confirm('Leave this passage? Your translation so far will be lost.')) return;
  tCount(); TS = null; clearInterval(T_TICK); show('home'); renderTab();
  if(history.state && history.state.layer === 'trans'){ SKIP_POP = true; history.back(); }
}
window.addEventListener('popstate', () => { if(history.state && history.state.layer === 'trans') return;   // only a sheet closed over this screen
  const on = document.querySelector('.screen.on'); if(on && on.id === 'trans' && !$('overlay').classList.contains('on')){ if(TS && !TS.res && TS.txt && !confirm('Leave this passage? Your translation so far will be lost.')){ try{ history.pushState({layer: 'trans'}, ''); }catch(e){} return; } tCount(); TS = null; show('home'); renderTab(); } });

document.body.insertAdjacentHTML('beforeend', `<section class="screen" id="trans">
  <div class="lbar"><button class="iconbtn" onclick="tLeave()" aria-label="Stop">${icon('x')}</button><div class="t-head">Translation</div><span class="timer" id="ttimer">0:00</span></div>
  <div class="qwrap" id="tbody"></div><div class="lfoot" id="tfoot"></div></section>`);
setTimeout(tPrefetch, 3000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(tPrefetch, 1500); });
window.addEventListener('online', () => setTimeout(tPrefetch, 1500));

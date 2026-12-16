'use strict';
/* =====================================================================
   Cymraeg · Memory pictures
   ---------------------------------------------------------------------
   On the back of a word card: "Add a picture". Claude (the Snap key) turns the word's
   memory hook into three different scenes; Gemini (Peter's Google key) draws them in one
   fixed cartoon style. Peter picks one, or asks for three more.
   The chosen picture is shrunk to 512 px and:
     - shown at once from this phone's picture cache (cache 'cymraeg-img', kept by sw.js),
     - set as the word's `img` (an edit, so it rides in the GitHub backup),
     - committed to gramadeg/img/ in PMc-apps with the GitHub key, so every device gets it.
   If the commit fails (no signal, or the key can't write to PMc-apps) it waits in
   localStorage 'cymraeg-img-pending' and is retried when the app opens or comes online.
   Keys stay on this phone; neither is in the backups.
   ===================================================================== */
const PGKEY = 'cymraeg-gemini', PGMODEL = 'cymraeg-gemini-model', PPEND = 'cymraeg-img-pending', PCACHE = 'cymraeg-img';
const P_REPO = 'peterwmcdonald-prog/PMc-apps', P_DIR = 'gramadeg/img/', GEM = 'https://generativelanguage.googleapis.com/v1beta/';
const P_STYLE = `Flat cartoon illustration for a language-learning flashcard. Thick clean black outlines, bright simple flat colours (no more than six), plain white background, square format. One clear scene with one or two characters or objects, large in the frame, easy to read on a small phone screen. Friendly and a little silly. No text, letters, numbers, labels or speech-bubble words anywhere in the image; symbols such as arrows, ticks, stars or sound lines are fine.`;
const pgKey = () => { try{ return localStorage.getItem(PGKEY) || ''; }catch(e){ return ''; } };
let PIC = null;   // {id, cands:[{scene, caption, blob, url, err}], prev:[scenes], busy, gen}

/* ---------------- Gemini key ---------------- */
function picKeySheet(msg, then){
  openSheet('Pictures: set up', `${msg ? `<p><b>${esc(msg)}</b></p>` : ''}<div class="setrow"><p>One-off setup with your Google account (the one with Google AI Pro).</p>
  <ol class="steps"><li>Open <b>Google AI Studio</b> (button below) and sign in.</li>
  <li>Tap <b>Claim monthly credits</b> in the menu and follow it through. Your AI Pro plan gives $10 a month; a new billing account asks for a $5 top-up first.</li>
  <li>Go to <b>Get API key</b> → <b>Create API key</b> in that same project → <b>Copy</b>.</li>
  <li>Come back here, paste it in the box and tap <b>Save</b>.</li></ol>
  <a class="btn ghost" style="text-decoration:none" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Open Google AI Studio</a>
  <input class="typein" id="pgKeyIn" style="font-size:15px;margin-top:12px" placeholder="AQ.… or AIza…" autocomplete="off" autocapitalize="off" spellcheck="false" value="">
  <button class="btn blue" onclick="picKeySave(${then ? `'${esc(then)}'` : ''})">Save</button>
  <p style="font-size:13px;color:var(--dim)">The key stays on this phone only. Each set of three pictures costs about 10p.</p></div>`);
}
function picKeySave(then){
  const k = ($('pgKeyIn').value || '').trim();
  if(!/^(AIza[\w-]{30,}|AQ\.[\w.-]{20,})$/.test(k)){ toast('That doesn\'t look like a Google key (starts AQ. or AIza)'); return; }
  try{ localStorage.setItem(PGKEY, k); localStorage.removeItem(PGMODEL); }catch(e){ toast('Could not save on this phone'); return; }
  if(then) picOpen(then); else { closeSheet(); toast('Saved'); }
}
function picKeyForget(){ if(confirm('Remove the Google key from this phone?')){ try{ localStorage.removeItem(PGKEY); localStorage.removeItem(PGMODEL); }catch(e){} if(typeof openSettings === 'function') openSettings(); } }
function picSettingsHtml(){
  const n = picPending().length;
  let mod = ''; try{ mod = localStorage.getItem(PGMODEL) || ''; }catch(e){}
  return `<p>${pgKey() ? 'On' + (mod ? ' (' + esc(mod) + ')' : '') + '. On the back of a word card, tap “Add a picture” for three to choose from.' : 'Not set up yet. Uses your Google AI Pro credits.'}${n ? ` <b>${n} picture${n === 1 ? '' : 's'} waiting to upload.</b>` : ''}</p>
    ${pgKey() ? `<button class="btn ghost" onclick="picKeySheet()">Change key</button><button class="btn ghost" onclick="picKeyForget()">Remove key</button>` : `<button class="btn blue" onclick="picKeySheet()">Set up</button>`}
    ${n ? `<button class="btn ghost" onclick="picRetry(true)">Upload waiting pictures</button>` : ''}`;
}

/* ---------------- Gemini: pick an image model, draw one picture ---------------- */
async function gemModels(){
  let r; try{ r = await timed(GEM + 'models?pageSize=1000', {headers: {'x-goog-api-key': pgKey()}}, 20000); }catch(e){ throw new Error('No connection. Check your signal and try again.'); }
  const j = await r.json().catch(() => ({}));
  if(r.status === 400 || r.status === 401 || r.status === 403) throw new Error('Google did not accept the key.');
  if(!r.ok) throw new Error('Could not list Google models: ' + ((j.error && j.error.message) || r.status));
  const ids = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''))
    .filter(id => /image|banana/i.test(id) && !/imagen|tts|audio|video|veo/i.test(id));
  // Cheapest good one first: Nano Banana 2.1 / 3 / 2, then anything else, the Pro models last.
  const score = id => (/pro/i.test(id) ? 10 : 0) + (/2[.-]1|banana-3|nano-banana-3/i.test(id) ? 0 : /banana-2|flash-image/i.test(id) ? 1 : 2) + (/preview|exp/i.test(id) ? 0.5 : 0);
  return ids.sort((a, b) => score(a) - score(b));
}
function gemErr(r, j){
  const m = (j.error && j.error.message) || ('error ' + r.status), st = (j.error && j.error.status) || '';
  if(/API_KEY|api key/i.test(m) || r.status === 401) return Object.assign(new Error('Google did not accept the key.'), {key: true});
  if(r.status === 429 || st === 'RESOURCE_EXHAUSTED') return new Error('Google says there is no quota left. Picture models need billing: check “Claim monthly credits” in Google AI Studio.');
  if(r.status === 403) return new Error('Google refused: ' + m);
  return new Error('Google said (' + r.status + '): ' + m);
}
async function gemDraw(prompt){
  let cached = ''; try{ cached = localStorage.getItem(PGMODEL) || ''; }catch(e){}
  let list = cached ? [cached] : await gemModels(), listed = !cached, tried = [];
  if(!list.length) throw new Error('Your Google key has no picture model. Check the key is from AI Studio.');
  let mods = ['IMAGE'];
  for(let n = 0; n < 8; n++){
    const model = list.find(m => !tried.includes(m));
    if(!model){ if(!listed){ listed = true; list = await gemModels(); continue; } break; }
    const body = {contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: {responseModalities: mods, imageConfig: {aspectRatio: '1:1'}}};
    let r, j;
    for(let a = 0; ; a++){   // one quiet retry if the phone drops the connection
      try{ ({r, j} = await gemSend(model, body)); break; }
      catch(e){ if(a >= 1) throw new Error('No connection, or Google took too long. Try again.'); }
    }
    if(r.ok){
      const parts = j.parts || [], im = parts.find(p => p.inlineData || p.inline_data);
      if(!im){ const why = ((j.candidates || [])[0] || {}).finishReason || (j.promptFeedback && j.promptFeedback.blockReason) || 'no picture'; throw new Error('Google drew nothing (' + why + ').'); }
      try{ localStorage.setItem(PGMODEL, model); }catch(e){}
      const d = im.inlineData || im.inline_data; return {b64: d.data, type: d.mimeType || d.mime_type || 'image/png'};
    }
    const m = (j.error && j.error.message) || '';
    if(r.status === 400 && /modalit/i.test(m) && mods.length === 1){ mods = ['TEXT', 'IMAGE']; continue; }   // older models want text allowed too
    if(r.status === 404 || (r.status === 400 && /not (found|supported)|unsupported/i.test(m))){ tried.push(model); if(model === cached){ try{ localStorage.removeItem(PGMODEL); }catch(e){} } continue; }
    throw gemErr(r, j);
  }
  throw new Error('No Google picture model worked: ' + (tried.join(', ') || 'none found') + '.');
}
// Streamed, so the phone sees data arriving: iPhone drops a request that stays silent for about a minute.
// Gives up only after 90 seconds with nothing arriving, or 3 minutes in all. Returns {r, j}; on success
// j.parts holds every part from every chunk.
async function gemSend(model, body){
  const c = new AbortController(); let idle; const poke = () => { clearTimeout(idle); idle = setTimeout(() => c.abort(), 90000); };
  const cap = setTimeout(() => c.abort(), 180000); poke();
  try{
    const r = await fetch(GEM + 'models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {method: 'POST', headers: {'content-type': 'application/json', 'x-goog-api-key': pgKey()}, body: JSON.stringify(body), signal: c.signal});
    if(!r.ok){ let j = await r.json().catch(() => ({})); if(Array.isArray(j)) j = j[0] || {}; return {r, j}; }
    const j = {parts: [], candidates: []}; let buf = '';
    const take = line => { if(!line.startsWith('data:')) return; let e; try{ e = JSON.parse(line.slice(5)); }catch(x){ return; }
      const cd = (e.candidates || [])[0]; if(cd){ ((cd.content || {}).parts || []).forEach(p => j.parts.push(p)); if(cd.finishReason) j.candidates = [{finishReason: cd.finishReason}]; }
      if(e.promptFeedback) j.promptFeedback = e.promptFeedback; };
    const rd = r.body.getReader(), dec = new TextDecoder();
    for(;;){ const x = await rd.read(); if(x.done) break; poke(); buf += dec.decode(x.value, {stream: true});
      const lines = buf.split('\n'); buf = lines.pop(); lines.forEach(take); }
    take(buf.trim());
    return {r, j};
  } finally { clearTimeout(idle); clearTimeout(cap); }
}
// 512 × 512, WebP where the phone can make it (iPhone Safari can't, so JPEG there).
function picShrink(b64, type){ return new Promise((res, rej) => { const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); const k = Math.max(512 / img.width, 512 / img.height), w = img.width * k, h = img.height * k;
    x.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
    c.toBlob(b => b && b.type === 'image/webp' ? res(b) : c.toBlob(j => j ? res(j) : rej(new Error('Could not shrink the picture')), 'image/jpeg', 0.85), 'image/webp', 0.8); };
  img.onerror = () => rej(new Error('Could not read the picture')); img.src = 'data:' + type + ';base64,' + b64; }); }

/* ---------------- Claude: three different scenes from the hook ---------------- */
async function picScenes(w, prev){
  const fallback = () => [0, 1, 2].map(i => ({scene: `A picture that makes this memory hook for the Welsh word "${w.cy}" (meaning "${w.en}") easy to see: ${w.hook || w.en}. ${['', 'Use a different composition from the obvious one.', 'Make it a little more absurd.'][i]}`, caption: ''}));
  if(typeof aiKey !== 'function' || !aiKey()) return fallback();
  const tool = {name: 'scenes', description: 'Three picture ideas for the card.', input_schema: {type: 'object', properties: {scenes: {type: 'array', minItems: 3, maxItems: 3, items: {type: 'object', properties: {
    scene: {type: 'string', description: 'Instructions for the illustrator: exactly what to draw, 2-4 sentences. No words in the picture.'},
    caption: {type: 'string', description: 'Under 12 words, for Peter: what the picture shows and how it links to the Welsh.'}}, required: ['scene', 'caption']}}}, required: ['scenes']}};
  const sys = `You design memory pictures for Welsh flashcards for Peter, an adult learner (South Wales course, Sylfaen to Canolradd). Cards are tested both ways, so a picture must help him produce the Welsh from the English, not just recognise the meaning.
Rules for each scene:
- Build it on the memory hook: the sound-alike thing (or linked word) must be the main subject and must be DOING the meaning. A picture of the meaning alone is not enough.
- One actor, one action, caught mid-action. For verbs and abstract words, show one concrete moment where the meaning is unmistakable; show change with a before-and-after or an arrow; show depth, size or pain by contrast.
- Nothing that is not part of the hook: no background clutter, no extra jokes.
- No written words, letters or numbers in the picture. Symbols (arrows, ticks, sound lines) are fine.
- Keep it friendly; silly is good. Nothing violent, gory or rude.
- The three scenes must be clearly different ideas, not the same picture redrawn. If the hook is weak, one scene may use a better sound-alike of your own, and say so in its caption.
Use British English. Reply only by calling the scenes tool once.`;
  const msg = `Welsh: ${w.cy}\nEnglish: ${w.en}${w.sense ? ' (' + w.sense + ')' : ''}\nWord class: ${w.type || ''}\nMemory hook (${w.hk || 'none'}): ${w.hook || '(none yet: invent a sound-alike)'}${w.notes ? '\nNotes: ' + w.notes : ''}`
    + (prev.length ? `\n\nHe has already seen and turned down these ideas; give three new, different ones:\n- ${prev.join('\n- ')}` : '');
  const j = await aiCall({max_tokens: 2000, system: sys, messages: [{role: 'user', content: msg}], tools: [tool], tool_choice: {type: 'auto'}}, {prefer: /sonnet/i, cap: 60000});   // Sonnet: much quicker than Opus for this
  const t = (j.content || []).find(c => c.type === 'tool_use'), s = t && t.input && t.input.scenes;
  return Array.isArray(s) && s.length ? s.slice(0, 3).map(x => ({scene: String(x.scene || ''), caption: String(x.caption || '')})) : fallback();
}

/* ---------------- the picker ---------------- */
function picOpen(id){
  const w = wordOf(id); if(!w) return;
  if(!pgKey()) return picKeySheet('', id);
  if(PIC && PIC.id !== id && PIC.busy){ const o = wordOf(PIC.id); if(!confirm(`Pictures for ${o ? o.cy : 'another word'} are still being drawn. Drop them and start on ${w.cy}?`)) return picDraw(); }
  if(!PIC || PIC.id !== id) PIC = {id, cands: [], prev: [], busy: false, gen: 0};
  picStatus();
  if(!PIC.cands.length && !PIC.busy) return picMore();
  picDraw();
}
const picInReview = () => typeof WR !== 'undefined' && WR && document.getElementById('wreview') && document.getElementById('wreview').classList.contains('on');
function picDraw(){
  if(!PIC) return; const w = wordOf(PIC.id); if(!w) return;
  const cell = (c, i) => c.url ? `<button class="p-cand" onclick="picUse(${i})"><img src="${c.url}" alt="${esc(c.caption)}">${c.caption ? `<small>${esc(c.caption)}</small>` : ''}</button>`
    : c.err ? `<button class="p-cand p-err" onclick="picRedo(${i})" ${c.scene ? '' : 'disabled'}><small>${esc(c.err)}${c.scene ? '<br><b>Tap to try this one again</b>' : ''}</small></button>`
    : `<div class="p-cand p-wait"><div class="spin"></div><small>${c.caption ? esc(c.caption) : 'Drawing…'}</small></div>`;
  const body = PIC.cands.length ? `<p class="p-sub">Tap the one that sticks.</p><div class="p-grid">${PIC.cands.map(cell).join('')}</div>`
    : `<div class="xload"><div class="spin"></div><p>Thinking up three pictures…</p></div>`;
  const hint = PIC.busy && picInReview() ? `<p class="p-sub">No need to wait: close this and carry on with your cards. Tap 🖼 at the top when they're ready.</p>` : '';
  openSheet('Memory picture', `<span data-pic></span>${w.hook ? `<div class="p-hook">${esc(w.hook)}</div>` : ''}${hint}${body}
    <button class="btn ghost" onclick="picMore()" ${PIC.busy ? 'disabled' : ''}>None of these – make 3 more</button>
    ${w.img ? `<button class="btn ghost" onclick="picRemove('${w.id}')">Remove the current picture</button>` : ''}`, w.cy + ' · ' + w.en);
}
const picOpenNow = () => $('overlay').classList.contains('on') && !!$('sheet').querySelector('[data-pic]');
// Top-bar button in a review: shows while pictures are drawing, highlights when they are ready.
function picStatus(){
  const b = document.getElementById('wpic'); if(!b) return;
  if(!PIC || (!PIC.busy && !PIC.cands.length)){ b.hidden = true; return; }
  const ready = PIC.cands.filter(c => c.url).length, w = wordOf(PIC.id);
  b.hidden = false; b.classList.toggle('ready', !PIC.busy && ready > 0);
  b.innerHTML = PIC.busy ? `🖼 <span class="spin"></span>` : `🖼 ${ready ? 'Ready' : '!'}`;
  b.setAttribute('aria-label', (PIC.busy ? 'Drawing pictures for ' : 'Pictures for ') + (w ? w.cy : ''));
}
function picFromBar(){ if(PIC) picOpen(PIC.id); }
async function picMore(){
  const P = PIC; if(!P || P.busy) return; const w = wordOf(P.id), gen = ++P.gen; if(!w) return;
  const live = () => PIC === P && gen === P.gen;
  P.prev = P.prev.concat(P.cands.map(c => c.scene)).slice(-12); P.cands.forEach(c => c.url && URL.revokeObjectURL(c.url));
  P.cands = []; P.busy = true; picDraw(); picStatus();
  try{
    const sc = await picScenes(w, P.prev); if(!live()) return;
    P.cands = sc.map(s => Object.assign({}, s)); if(picOpenNow()) picDraw();
    await Promise.all(P.cands.map(c => picDrawOne(c, gen, P)));
    if(live() && P.cands.every(c => c.err) && /key/i.test(P.cands[0].err)){ P.busy = false; picStatus(); return picKeySheet(P.cands[0].err, P.id); }
  }catch(e){ P.cands = [{err: e.message || 'Something went wrong'}]; }
  finally{ if(live()){ P.busy = false; picStatus();
    if(picOpenNow()) picDraw();
    else if(P.cands.some(c => c.url)) toast(picInReview() ? 'Pictures ready for ' + w.cy + ' – tap 🖼 at the top' : 'Pictures ready for ' + w.cy); } }
}
async function picDrawOne(c, gen, P){
  P = P || PIC; c.err = ''; const t0 = Date.now();
  try{ const d = await gemDraw(P_STYLE + '\n\nScene: ' + c.scene); c.blob = await picShrink(d.b64, d.type); c.url = URL.createObjectURL(c.blob); }
  catch(e){ c.err = (e.message || 'Failed') + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)'; if(e.key){ try{ localStorage.removeItem(PGMODEL); }catch(x){} } }
  if(PIC === P && gen === P.gen && picOpenNow()) picDraw();
}
async function picRedo(i){ const c = PIC && PIC.cands[i]; if(!c || !c.scene || c.busy) return; c.busy = true; c.err = ''; picDraw(); await picDrawOne(c, PIC.gen); c.busy = false; if(picOpenNow()) picDraw(); }
async function picUse(i){
  const c = PIC && PIC.cands[i]; if(!c || !c.blob) return; const w = wordOf(PIC.id); if(!w) return;
  const ext = c.blob.type === 'image/webp' ? 'webp' : 'jpg', name = w.id + '-' + Date.now().toString(36) + '.' + ext;
  try{ const cache = await caches.open(PCACHE); await cache.put(new URL('img/' + name, location.href).href, new Response(c.blob, {headers: {'content-type': c.blob.type}})); }catch(e){}
  wSetEdit(w.id, {img: name});
  const b64 = await new Promise(res => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.readAsDataURL(c.blob); });
  picQueue({name, b64, cy: w.cy});
  PIC.cands.forEach(x => x.url && URL.revokeObjectURL(x.url)); PIC = null; picStatus();
  closeSheet(); if(WR && WR.cur) wDraw();
  toast('Picture saved');
  picRetry(false);
}
function picRemove(id){ if(!confirm('Take the picture off this card?')) return; wSetEdit(id, {img: ''}); PIC = null; picStatus(); closeSheet(); if(WR && WR.cur) wDraw(); }

/* ---------------- upload to PMc-apps (waits if it can't) ---------------- */
function picPending(){ try{ const a = JSON.parse(localStorage.getItem(PPEND)); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
function picSetPending(a){ try{ localStorage.setItem(PPEND, JSON.stringify(a)); return true; }catch(e){ return false; } }
function picQueue(item){ if(!picSetPending(picPending().filter(x => x.name !== item.name).concat(item))) toast('Phone storage full: this picture is on this phone only'); }
let PIC_UP = false;
async function picRetry(manual){
  const list = picPending(); if(!list.length || PIC_UP) return; if(navigator.onLine === false){ if(manual) toast('No signal'); return; }
  const g = typeof ghCfg === 'function' ? ghCfg() : {};
  if(!g.tok){ if(manual) toast('Connect GitHub backup first (Settings)'); return; }
  PIC_UP = true; let ok = 0, why = '';
  try{
    for(const it of list){
      let r; try{ r = await timed(GH_API + '/repos/' + P_REPO + '/contents/' + P_DIR + it.name, {method: 'PUT', headers: ghHead(g.tok), cache: 'no-store',
        body: JSON.stringify({message: 'Cymraeg: memory picture for ' + it.cy, content: it.b64})}, 45000); }catch(e){ why = 'net'; break; }
      if(r.ok || r.status === 422){ ok++; picSetPending(picPending().filter(x => x.name !== it.name)); continue; }   // 422 = already there
      why = (r.status === 401 || r.status === 403 || r.status === 404) ? 'key' : 'other'; break;
    }
  } finally { PIC_UP = false; }
  if(why === 'key') toast('Picture saved on this phone. To share it to your other devices, give your GitHub key access to PMc-apps');
  else if(manual) toast(ok ? 'Uploaded ' + ok : why === 'net' ? 'No connection – try again' : 'GitHub upload failed – try later');
  if(typeof settingsOpen === 'function' && settingsOpen()) openSettings();
}
window.addEventListener('online', () => picRetry(false));
(function(){ const u = document.getElementById('wundo'); if(u && !document.getElementById('wpic')) u.insertAdjacentHTML('beforebegin', '<button class="w-picbar" id="wpic" hidden onclick="picFromBar()"></button>'); })();
window.addEventListener('load', () => setTimeout(() => picRetry(false), 4000));

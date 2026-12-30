'use strict';
/* =====================================================================
   Cymraeg · Memory pictures
   ---------------------------------------------------------------------
   On the back of a word card: "Add a picture". Claude (the Snap key) turns the word's
   memory hook into three different scenes; Gemini (Peter's Google key) draws them in one
   fixed cartoon style. Peter picks one, or asks for three more.
   The chosen picture is shrunk to 512 px and:
     - kept in this phone's picture cache (cache 'cymraeg-img', kept by sw.js),
     - set as the word's `img` (an edit, so it rides in the GitHub backup),
     - saved to cymraeg/pictures/ in the private backup repo (pmc-data) with the backup key.
   If the upload fails (no signal) it waits in localStorage 'cymraeg-img-pending' and is
   retried when the app opens or comes online.
   Showing one: memory, then the phone's cache, then the upload queue, then pmc-data.
   Until 24 Dec 2026 pictures were sent to PMc-apps, which the key can't write to, so none arrived.
   Words with GIFs ready show those first; Google is only used if he turns them down.
   Keys stay on this phone; neither is in the backups.
   ===================================================================== */
const PGKEY = 'cymraeg-gemini', PGMODEL = 'cymraeg-gemini-model', PPEND = 'cymraeg-img-pending', PCACHE = 'cymraeg-img';
const P_DIR = 'cymraeg/pictures/', GEM = 'https://generativelanguage.googleapis.com/v1beta/';
const P_STYLE = `Flat cartoon illustration for a language-learning flashcard. Thick clean black outlines, bright simple flat colours (no more than six), plain white background, square format. One clear scene with one or two characters or objects, large in the frame, easy to read on a small phone screen. Friendly and a little silly. No text, letters, numbers, labels or speech-bubble words anywhere in the image; symbols such as arrows, ticks, stars or sound lines are fine.`;
const pgKey = () => { try{ return localStorage.getItem(PGKEY) || ''; }catch(e){ return ''; } };
// One set of pictures per word, so several words can be on the go at once. PIC is the set open in the picker.
// {id, cands:[{scene, caption, blob, url, err}], prev:[scenes], busy, gen}
const PICS = new Map(); let PIC = null, PIC_LIST = false;   // PIC_LIST: the picker was opened from the list
const P_MAXDRAW = 6;   // pictures drawn at the same moment (two words' worth); the rest wait their turn
let P_ON = 0; const P_WAIT = [];
const picLive = (P, gen) => PICS.get(P.id) === P && P.gen === gen;
// GIFs drawn by Claude ahead of time (gif.js, gifs/gifs.json): {wordId: [[caption, drawing], …]}, one to three each; a rebuilt word has one. A chosen one is img 'gif:V0093:1'.
let GIFS = {};
const gifIs = name => /^gif:[VA]\d{4}:\d$/.test(name || '');
const gifPick = name => { const [, id, n] = String(name).split(':'), g = GIFS[id] || []; return g[+n] || g[0] || []; };   // a rebuilt word has fewer: an old choice shows the new one
const gifSpec = name => gifPick(name)[1];
// The words under a chosen GIF are that GIF's own. The word's stored hook follows only for old GIFs, which don't all carry the sound.
const gifCap = name => esc(gifPick(name)[0] || '');
const gifWhole = name => (GIFS[String(name).split(':')[1]] || []).length === 1;
const gifsFor = id => (typeof GIF !== 'undefined' && GIFS[id]) || null;
function gifFill(){ document.querySelectorAll('[data-gifcap]').forEach(el => { const n = el.dataset.gifcap, c = gifCap(n); if(!c) return; el.removeAttribute('data-gifcap'); el.innerHTML = c; const h = el.parentNode.querySelector('.w-hookold:not(.w-old-link)'); if(h && gifWhole(n)) h.remove(); });
  document.querySelectorAll('[data-gif]').forEach(el => { const sp = gifSpec(el.dataset.gif); if(!sp) return; el.removeAttribute('data-gif'); try{ GIF.mount(el, sp); }catch(e){ el.className = 'w-imgmiss'; el.textContent = 'This GIF didn’t play.'; } }); }
// Ready = it passed tools/gif_check.py (the sound-alike is close to the Welsh AND on screen) or it's one of his. The rest are rough.
const gifReady = id => (gifsFor(id) || []).some(g => g[2]);
// Up to three versions of each word (30 Dec 2026). 👎 is about ONE version: it's remembered in W.gifno and the next version takes its place at once.
//   W.gifno   {id: [[caption, why, day], …]}   versions he turned down     W.gifrate {id: [caption, 1 or -1, why, day]}   his latest rating
// Both ride in the GitHub backup. When every version is turned down the word is on the redraw list: tools/gif_queue.py reads it.
const gifNo = id => W.gifno[id] || [];
const gifIsNo = (id, i) => { const g = (gifsFor(id) || [])[i], r = W.gifrate[id]; return !!g && (gifNo(id).some(x => x[0] === g[0]) || !!(r && r[1] < 0 && r[0] === g[0])); };
const gifLive = id => (gifsFor(id) || []).findIndex((g, i) => !gifIsNo(id, i));   // the first version he hasn't turned down, or -1
const gifLeft = id => (gifsFor(id) || []).filter((g, i) => !gifIsNo(id, i)).length;
const gifUpOn = (id, i) => { const g = (gifsFor(id) || [])[i], r = W.gifrate[id]; return !!(g && r && r[1] > 0 && r[0] === g[0]); };
const gifRated = id => { const g = gifsFor(id); return !g ? 0 : g.some((x, i) => gifUpOn(id, i)) ? 1 : gifLive(id) < 0 ? -1 : 0; };
const gifBinned = id => gifRated(id) < 0;
const gifOk = id => { const g = gifsFor(id), n = gifLive(id); return gifRated(id) > 0 || (n >= 0 && !!g[n][2]); };
const gifBtn = id => gifBinned(id) ? 'New GIFs on the way' : !gifOk(id) ? 'Rough GIF: look first' : gifLeft(id) === 1 ? 'GIF ready: add it' : gifLeft(id) + ' GIFs ready: add one';
const gifNow = id => { const w = wordOf(id), m = /^gif:[VA]\d{4}:(\d)$/.exec((w && w.img) || ''), g = gifsFor(id) || []; const n = m ? (g[+m[1]] ? +m[1] : 0) : gifLive(id); return Math.max(0, n); };   // the version on show
const GIF_WHY = ['Doesn’t sound like the word', 'Can’t tell what it is', 'Doesn’t show the meaning', 'Boring'];
const gifWhyHtml = act => `<div class="p-why">${GIF_WHY.map((t, i) => `<button onclick="${act}(${i})">${t}</button>`).join('')}</div><input class="typein" id="gifNote" maxlength="200" style="font-size:16px;margin-top:10px" placeholder="Or say it in your own words" autocomplete="off">`;
const gifWhy = i => i >= 0 ? GIF_WHY[i] : (($('gifNote') || {}).value || '').trim();
let G_SAVE = 0;
function gifRate(id, r, why, i){ const g = gifsFor(id), w = wordOf(id); if(!g || !w) return; if(i == null) i = gifNow(id); const c = g[i][0];
  W.gifrate[id] = [c, r, why || '', today()];
  if(r < 0){ const l = gifNo(id).filter(x => x[0] !== c); l.push([c, why || '', today()]); W.gifno[id] = l.slice(-12); }
  else if(W.gifno[id]) W.gifno[id] = gifNo(id).filter(x => x[0] !== c);
  if(r < 0 && w.img === 'gif:' + id + ':' + i){ const n = gifLive(id); if(n < 0) W.gifwait[id] = 1; wSetEdit(id, {img: n < 0 ? '' : 'gif:' + id + ':' + n}); }
  else { if(r < 0 && gifLive(id) < 0 && !W.gifwait[id]) W.gifwait[id] = 2; wSave(); }
  gifSaveSoon(); }
function gifSaveSoon(){ clearTimeout(G_SAVE); G_SAVE = setTimeout(() => { if(typeof cloudSave === 'function') cloudSave(); }, 15000); }   // one backup when he pauses, so Claude can see them
const gifRedraw = () => { if(typeof WR !== 'undefined' && WR && WR.cur && $('wbody')) wDraw(); picStatus(); };
// 👍 👎 under a GIF, on the card and in the sheet
const gifRateRow = id => `<div class="g-rate"><span>${gifsFor(id) && gifsFor(id).length > 1 && !gifBinned(id) ? 'Version ' + (gifNow(id) + 1) + ' of ' + gifsFor(id).length : 'Does it stick?'}</span><button class="${gifUpOn(id, gifNow(id)) ? 'on' : ''}" aria-label="Yes, it sticks" onclick="event.stopPropagation();gifUp('${id}')">👍</button><button class="${gifBinned(id) ? 'bad' : ''}" aria-label="No, show me a different one" onclick="event.stopPropagation();gifDown('${id}')">👎</button></div>`;
function gifUp(id){ gifRate(id, 1); closeSheet(); gifRedraw(); toast('Kept. This one won’t be changed'); }
let G_DOWN = null;
function gifDown(id){ const i = gifNow(id), g = gifsFor(id); if(!g) return; G_DOWN = [id, g[i][0]]; gifRate(id, -1, '', i); closeSheet(); gifRedraw(); const w = wordOf(id);
  if(gifLive(id) >= 0){ if(!gifIs(w.img)) gifSheet(id); toast('Here’s a different one'); return; }   // swapped at once: no questions
  openSheet('That was the last one', `<p class="p-sub">New versions are on the order list. What should they do better? You can skip this.</p>${gifWhyHtml('gifDownWhy')}
    <button class="btn blue" onclick="gifDownWhy(-1)">Done</button>`, w.cy + ' · ' + w.en); }
function gifWhySave(id, c, t){ if(!t) return; (gifNo(id).find(x => x[0] === c) || [])[1] = t; if(W.gifrate[id] && W.gifrate[id][0] === c) W.gifrate[id][2] = t; wSave(); gifSaveSoon(); }
function gifDownWhy(i){ const t = gifWhy(i); if(G_DOWN) gifWhySave(G_DOWN[0], G_DOWN[1], t); closeSheet(); toast('New versions ordered'); }

/* Rate GIFs: flick through them one at a time, the words he misses most first. Changes no card and no schedule. */
let GR = null;
const gifFresh = id => W.gifnew[id] || (W.gifrate[id] && W.gifrate[id][1] < 0) || gifNo(id).length ? 1 : 0;   // redrawn since he turned one down: show these first
function gifRateList(){
  const m = {}; W.log.forEach(e => { if(e[2] === 1){ const id = e[1].slice(0, 5); m[id] = (m[id] || 0) + 1; } });
  const st = new Set(wStartedKeys().map(k => k.slice(0, 5)));
  return Object.keys(GIFS).filter(id => wordOf(id) && st.has(id) && !gifRated(id)).sort((a, b) => gifFresh(b) - gifFresh(a) || (m[b] || 0) - (m[a] || 0) || (a < b ? -1 : 1));
}
function gifRateStart(){ const l = gifRateList(); if(!l.length){ toast(Object.keys(GIFS).length ? 'You’ve rated them all' : 'GIFs are still loading'); return; } GR = {l, i: 0, n: 0}; gifRateShow(); }
function gifRateShow(){
  if(!GR) return; const id = GR.l[GR.i], w = id && wordOf(id);
  if(!w){ const n = GR.n; GR = null; closeSheet(); toast(n + ' rated'); if(typeof renderWords === 'function') renderWords(); return; }
  const i = gifNow(id), g = gifsFor(id);
  openSheet('Rate GIFs', `<div class="g-word"><b>${esc(w.cy)}</b><span>${esc(w.en)}</span></div><div class="g-big" data-gif="gif:${id}:${i}"></div><p class="g-cap">${esc(g[i][0])}</p>
    <div id="gifAsk"><div class="g-btns"><button onclick="gifRateGo(-1)" aria-label="Rubbish">👎</button><button class="skip" onclick="gifRateGo(0)">Skip</button><button onclick="gifRateGo(1)" aria-label="Good">👍</button></div></div>`, `${g.length > 1 ? 'Version ' + (i + 1) + ' of ' + g.length + ' · ' : ''}${GR.l.length - GR.i} words to go`);
  gifFill();
}
function gifRateGo(r){ if(!GR) return; const id = GR.l[GR.i], i = gifNow(id), c = gifsFor(id)[i][0];
  if(r){ gifRate(id, r, '', i); GR.n++; }
  if(r < 0 && gifLive(id) >= 0){ gifRateShow(); return; }   // same word, next version
  if(r < 0){ GR.c = c; document.querySelector('.g-big').style.width = 'min(100%,22vh)'; $('gifAsk').innerHTML = `<p class="p-sub" style="margin-top:4px">New versions ordered. What should they do better? (optional)</p>${gifWhyHtml('gifRateWhy')}<button class="btn blue" onclick="gifRateWhy(-1)">Next</button>`; return; }
  GR.i++; gifRateShow(); }
function gifRateWhy(i){ if(!GR) return; gifWhySave(GR.l[GR.i], GR.c, gifWhy(i)); GR.i++; gifRateShow(); }
function gifSheet(id){
  const w = wordOf(id), g = gifsFor(id); if(!w || !g) return;
  openSheet('Memory GIF', `${w.hook ? `<div class="p-hook">${esc(w.hook)}</div>` : ''}<p class="p-sub">${gifBinned(id) ? 'You turned these down. New versions are on the order list.' : gifOk(id) ? 'Tap the one that sticks.' : 'This one hasn’t passed the check. Tap it if it works for you.'}</p>
    <div class="p-grid">${g.map(([c], i) => { const n = 'gif:' + id + ':' + i; return gifIsNo(id, i) && !gifBinned(id) ? '' : `<button class="p-cand${w.img === n ? ' on' : ''}" onclick="gifUse('${id}',${i})"><div class="p-gif" data-gif="${n}"></div><small>${esc(c)}</small></button>`; }).join('')}</div>
    <button class="btn ghost" onclick="picOpen('${id}', false, true)">None of these: draw pictures with Google (about 10p)</button>
    ${gifRateRow(id)}
    ${W.gifd[id] && w.img !== W.gifd[id] ? `<button class="btn ghost" onclick="gifBack('${id}')">Put my old picture back</button>` : ''}
    ${w.img ? `<button class="btn ghost" onclick="picRemove('${id}')">Remove the current picture</button>` : ''}`, w.cy + ' · ' + w.en);
  gifFill();
}
// A card has a picture only if he added it (Peter, 28 Dec 2026). GIFs wait behind the "GIF ready: add it" button.
// Once: undo 27 Dec, when every word got its GIF unasked. Words he had put a picture or GIF on himself keep the GIF
// (he asked for stills to become GIFs; W.gifd has the old still); GIFs that went on by themselves come off.
function gifAdopt(){
  if(W.gifClick || typeof V === 'undefined' || !V) return;
  const own = ['V0239', 'V0833', 'V0835', 'V0841'];   // GIFs he chose before then
  Object.keys(W.gifd).forEach(id => {
    const still = W.gifd[id] && !/\.svg$/.test(W.gifd[id]), e = W.ed[id];
    if(!still) delete W.gifd[id];
    if(!still && !own.includes(id) && e && gifIs(e.img)){ delete e.img; if(!Object.keys(e).length) delete W.ed[id]; }
    if(still && !(e && e.img)) W.ed[id] = Object.assign({}, e || {}, {img: 'gif:' + id + ':0'});
  });
  if(Object.keys(W.gifd).length) own.forEach(id => { const e = W.ed[id]; if(!(e && e.img)) W.ed[id] = Object.assign({}, e || {}, {img: 'gif:' + id + ':0'}); });
  W.gifClick = 1; wSave(); rebuildWords();
}
function gifBack(id){ wSetEdit(id, {img: W.gifd[id]}); closeSheet(); if(WR && WR.cur) wDraw(); toast('Old picture back'); }
function gifUse(id, i){ if(gifIsNo(id, i)){ const c = gifsFor(id)[i][0]; W.gifno[id] = gifNo(id).filter(x => x[0] !== c); if(W.gifrate[id] && W.gifrate[id][0] === c) delete W.gifrate[id]; } wSetEdit(id, {img: 'gif:' + id + ':' + i}); closeSheet(); if(typeof WR !== 'undefined' && WR && WR.cur) wDraw(); toast('GIF saved'); }
// New versions arrive by themselves: the file is fetched again each time he comes back to the app. W.gifwait {id: 1 it was on his card, so the new one goes straight on; 2 it wasn't}
let G_AT = 0;
function gifLoad(){ G_AT = Date.now();
  return timed('gifs/gifs.json', {cache: 'no-cache'}, 30000).then(r => r.ok ? r.json() : null).then(d => { if(!d) return; GIFS = d; gifAdopt(); gifArrived(); gifFill(); picStatus(); }).catch(() => {}); }
function gifArrived(){ if(typeof V === 'undefined' || !V) return; const got = Object.keys(W.gifwait).filter(id => wordOf(id) && gifLive(id) >= 0); if(!got.length) return;
  got.forEach(id => { const w = wordOf(id); if(W.gifwait[id] === 1 && !w.img) wSetEdit(id, {img: 'gif:' + id + ':' + gifLive(id)}); delete W.gifwait[id]; W.gifnew[id] = today(); });
  wSave(); toast('New GIFs: ' + got.slice(0, 3).map(id => wordOf(id).cy).join(', ') + (got.length > 3 ? ' and ' + (got.length - 3) + ' more' : '')); }
gifLoad();
document.addEventListener('visibilitychange', () => { if(!document.hidden && Date.now() - G_AT > 120000) gifLoad(); });
const picReady = P => !P.busy && P.cands.some(c => c.url);
async function picSlot(fn){
  if(P_ON >= P_MAXDRAW) await new Promise(go => P_WAIT.push(go)); else P_ON++;
  try{ return await fn(); } finally { const go = P_WAIT.shift(); if(go) go(); else P_ON--; }
}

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
  const gn = Object.keys(GIFS).length;
  return `<p><b>GIFs:</b> ${Object.keys(GIFS).filter(gifReady).length} ready, ${gn - Object.keys(GIFS).filter(gifReady).length} rough, drawn by Claude at no cost. Artwork: <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a>, CC BY-SA 4.0.</p><p><b>Google pictures:</b> ${pgKey() ? 'On' + (mod ? ' (' + esc(mod) + ')' : '') + '. On the back of a word card, tap “Add a picture” for three to choose from.' : 'Not set up yet. Uses your Google AI Pro credits.'}${n ? ` <b>${n} picture${n === 1 ? '' : 's'} waiting to upload.</b>` : ''}</p>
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
  if(r.status === 429 || st === 'RESOURCE_EXHAUSTED') return Object.assign(new Error('Google says there is no quota left. Picture models need billing: check “Claim monthly credits” in Google AI Studio.'), {quota: true});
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
function picOpen(id, fromList, google){
  const w = wordOf(id); if(!w) return;
  if(!google && !fromList && !w.img && !PICS.has(id) && gifOk(id)) return gifUse(id, gifLive(id));   // “GIF ready: add it”: one tap
  if(!google && gifsFor(id) && !PICS.has(id)) return gifSheet(id);   // free and already made, so shown first
  if(!pgKey()) return picKeySheet('', id);
  PIC_LIST = !!fromList;
  PIC = PICS.get(id); if(!PIC){ PIC = {id, cands: [], prev: [], busy: false, gen: 0}; PICS.set(id, PIC); }
  picStatus();
  if(!PIC.cands.length && !PIC.busy) return picMore();
  picDraw();
}
const picInReview = () => typeof WR !== 'undefined' && WR && document.getElementById('wreview') && document.getElementById('wreview').classList.contains('on');
function picDraw(){
  if(!PIC) return; const w = wordOf(PIC.id); if(!w) return;
  const cell = (c, i) => c.url ? `<button class="p-cand" onclick="picUse(${i})"><img src="${c.url}" alt="${esc(c.caption)}">${c.caption ? `<small>${esc(c.caption)}</small>` : ''}</button>`
    : c.err ? `<button class="p-cand p-err" onclick="picRedo(${i})" ${c.scene ? '' : 'disabled'}><small>${esc(c.err)}${c.scene ? '<br><b>Tap to try this one again</b>' : ''}</small></button>`
    : `<div class="p-cand p-wait"><div class="spin"></div><small>${c.caption ? esc(c.caption) : c.waiting ? 'Waiting its turn…' : 'Drawing…'}</small></div>`;
  const body = PIC.cands.length ? `<p class="p-sub">Tap the one that sticks.</p><div class="p-grid">${PIC.cands.map(cell).join('')}</div>`
    : `<div class="xload"><div class="spin"></div><p>Thinking up three pictures…</p></div>`;
  const hint = PIC.busy ? `<p class="p-sub">No need to wait: close this and carry on. You can start pictures for other words too. ${picInReview() ? 'Tap 🖼 at the top' : 'Tap 🖼 on the Words tab'} when they're ready.</p>` : '';
  openSheet('Memory picture', `<span data-pic></span>${w.hook ? `<div class="p-hook">${esc(w.hook)}</div>` : ''}${hint}${body}
    <button class="btn ghost" onclick="picMore()" ${PIC.busy ? 'disabled' : ''}>None of these – make 3 more</button>
    ${PICS.size > 1 ? `<button class="btn ghost" onclick="picList()">All pictures on the go (${PICS.size})</button>` : ''}
    <button class="btn ghost" onclick="picDrop()">${PIC.busy ? 'Stop: no picture for this word' : 'Drop these: no new picture'}</button>
    ${w.img ? `<button class="btn ghost" onclick="picRemove('${w.id}')">Remove the current picture</button>` : ''}`, w.cy + ' · ' + w.en);
}
const picSheetHas = sel => $('overlay').classList.contains('on') && !!$('sheet').querySelector(sel);
const picOpenNow = P => picSheetHas('[data-pic]') && (!P || PIC === P);
// Every word with pictures on the go: ready ones first.
function picList(){
  const all = [...PICS.values()].filter(P => wordOf(P.id)).sort((a, b) => picReady(b) - picReady(a)); if(!all.length) return closeSheet();
  openSheet('Pictures on the go', `<span data-piclist></span><div class="p-list">${all.map(P => { const w = wordOf(P.id), n = P.cands.filter(c => c.url).length;
    return `<button onclick="picOpen('${P.id}', true)"><span><b>${esc(w.cy)}</b> ${esc(w.en)}</span><span class="p-st${picReady(P) ? ' ready' : ''}">${P.busy ? `<span class="spin"></span>${n ? n + ' of 3' : 'Drawing'}` : n ? 'Ready' : 'Didn’t work'}</span></button>`; }).join('')}</div>
    <p class="p-sub">Choose from these before you close the app: sets you haven't picked from aren't kept.</p>`);
}
const picBtnText = w => { const P = PICS.get(w.id); return P && P.busy ? 'Drawing pictures…' : P && picReady(P) ? 'Pictures ready: choose one' : P && P.cands.length ? 'Pictures didn’t work: look' : gifsFor(w.id) ? (w.img ? 'Change picture' : gifBtn(w.id)) : w.img ? 'New picture' : 'Add a picture'; };
// The 🖼 button (review top bar and Words tab): how many words are drawing and how many are ready.
function picStatus(){
  const all = [...PICS.values()], busy = all.filter(P => P.busy).length, ready = all.filter(picReady).length, bad = all.filter(P => !P.busy && P.cands.length && !picReady(P)).length;
  document.querySelectorAll('[data-picbar]').forEach(b => {
    b.hidden = !(busy || ready || bad); if(b.hidden) return;
    b.classList.toggle('ready', ready > 0);
    b.innerHTML = '🖼 ' + [ready ? ready + (b.id === 'wpic' ? '' : ' ready') : '', busy ? `<span class="spin"></span>${busy}` : '', !ready && !busy ? '!' : ''].filter(Boolean).join(' ');
    b.setAttribute('aria-label', `Pictures: ${ready} ready, ${busy} drawing${bad ? `, ${bad} failed` : ''}`);
  });
  document.querySelectorAll('[data-picfor]').forEach(b => { const w = wordOf(b.dataset.picfor); if(w) b.textContent = '🖼 ' + picBtnText(w); });
  if(picSheetHas('[data-piclist]')) picList();
}
function picFromBar(){ const all = [...PICS.keys()]; if(all.length === 1) picOpen(all[0]); else if(all.length) picList(); }
function picForget(P){ PICS.delete(P.id); P.gen++; P.busy = false; P.cands.forEach(c => c.url && URL.revokeObjectURL(c.url)); if(PIC === P) PIC = null; picStatus(); }
// After choosing or dropping: back to the list if that's where he came from and there is more to choose.
function picNext(){ if(PIC_LIST && PICS.size) picList(); else closeSheet(); }
function picDrop(){ if(!PIC) return; picForget(PIC); picNext(); }
async function picMore(){
  const P = PIC; if(!P || P.busy) return; const w = wordOf(P.id), gen = ++P.gen; if(!w) return;
  const live = () => picLive(P, gen);
  P.prev = P.prev.concat(P.cands.map(c => c.scene).filter(Boolean)).slice(-12); P.cands.forEach(c => c.url && URL.revokeObjectURL(c.url));
  P.cands = []; P.busy = true; picDraw(); picStatus();
  try{
    const sc = await picScenes(w, P.prev); if(!live()) return;
    P.cands = sc.map(s => Object.assign({waiting: true}, s)); if(picOpenNow(P)) picDraw();
    await Promise.all(P.cands.map(c => picDrawOne(c, gen, P)));
    if(live() && picOpenNow(P) && P.cands.every(c => c.err) && /key/i.test(P.cands[0].err)){ P.busy = false; picStatus(); return picKeySheet(P.cands[0].err, P.id); }
  }catch(e){ if(live()) P.cands = [{err: e.message || 'Something went wrong'}]; }
  finally{ if(live()){ P.busy = false; picStatus();
    if(picOpenNow(P)) picDraw();
    else if(picReady(P)) toast('Pictures ready for ' + w.cy);
    else if(P.cands.length) toast('Pictures for ' + w.cy + ' didn’t work'); } }
}
async function picDrawOne(c, gen, P){
  c.err = ''; c.waiting = true;
  await picSlot(async () => {
    if(!picLive(P, gen)) return;   // dropped while waiting: don't pay for it
    c.waiting = false; if(picOpenNow(P)) picDraw(); const t0 = Date.now();
    try{
      let d; const ask = () => gemDraw(P_STYLE + '\n\nScene: ' + c.scene);
      try{ d = await ask(); }catch(e){ if(!e.quota) throw e; await new Promise(z => setTimeout(z, 15000)); if(!picLive(P, gen)) return; d = await ask(); }   // too many at once: wait, try once more
      const blob = await picShrink(d.b64, d.type); if(!picLive(P, gen)) return;
      c.blob = blob; c.url = URL.createObjectURL(blob);
    }catch(e){ c.err = (e.message || 'Failed') + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)'; if(e.key){ try{ localStorage.removeItem(PGMODEL); }catch(x){} } }
  });
  if(picLive(P, gen)){ if(picOpenNow(P)) picDraw(); else if(picSheetHas('[data-piclist]')) picList(); }
}
async function picRedo(i){ const P = PIC, c = P && P.cands[i]; if(!c || !c.scene || c.busy) return; c.busy = true; c.err = ''; picDraw(); await picDrawOne(c, P.gen, P); c.busy = false; picStatus(); if(picOpenNow(P)) picDraw(); }
async function picUse(i){
  const P = PIC, c = P && P.cands[i]; if(!c || !c.blob || P.used) return; const w = wordOf(P.id); if(!w) return; P.used = true;   // a second tap does nothing
  const ext = c.blob.type === 'image/webp' ? 'webp' : 'jpg', name = w.id + '-' + Date.now().toString(36) + '.' + ext;
  picRemember(name, c.blob); await picStore(name, c.blob);
  wSetEdit(w.id, {img: name});
  const b64 = await new Promise(res => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.readAsDataURL(c.blob); });
  picQueue({name, b64, cy: w.cy});
  const here = picOpenNow(P); picForget(P);
  if(here) picNext(); if(WR && WR.cur) wDraw();
  toast('Picture saved');
  picRetry(false);
}
function picRemove(id){ if(!confirm('Take the picture off this card?')) return; wSetEdit(id, {img: ''}); const P = PICS.get(id); if(P) picForget(P); closeSheet(); if(WR && WR.cur) wDraw(); }

/* ---------------- upload to pmc-data (waits if it can't) ---------------- */
function picPending(){ try{ const a = JSON.parse(localStorage.getItem(PPEND)); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
function picSetPending(a){ try{ localStorage.setItem(PPEND, JSON.stringify(a)); return true; }catch(e){ return false; } }
function picQueue(item){ if(!picSetPending(picPending().filter(x => x.name !== item.name).concat(item))) toast('Phone storage full: this picture is on this phone only'); }
// Base cards' drawings (V0156.svg …) ship with the app; pictures made on the phone are ID-stamp.jpg/webp.
const picIsOwn = name => /^[\w-]+-[a-z0-9]+\.(jpg|webp)$/.test(name || '');
const PMEM = {}, PLOAD = {};   // name -> object URL; name -> load in progress
const picKeyUrl = name => new URL('img/' + name, location.href).href;
const picType = name => /\.webp$/.test(name) ? 'image/webp' : 'image/jpeg';
function picRemember(name, blob){ return PMEM[name] || (PMEM[name] = URL.createObjectURL(blob)); }
async function picStore(name, blob){   // stored as plain bytes, not a Blob, which iPhone can lose track of
  try{ const cache = await caches.open(PCACHE); await cache.put(picKeyUrl(name), new Response(await blob.arrayBuffer(), {headers: {'content-type': picType(name)}})); return true; }catch(e){ return false; } }
async function picFromPhone(name){
  try{ const hit = await (await caches.open(PCACHE)).match(picKeyUrl(name)); if(hit){ const buf = await hit.arrayBuffer(); if(buf.byteLength) return new Blob([buf], {type: picType(name)}); } }catch(e){}
  const q = picPending().find(x => x.name === name); if(!q) return null;
  try{ const s = atob(q.b64), by = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) by[i] = s.charCodeAt(i);
    const blob = new Blob([by], {type: picType(name)}); await picStore(name, blob); return blob; }catch(e){ return null; }
}
async function picFromGitHub(name){
  const g = ghCfg(); if(!g.tok || !g.repo) throw new Error('none');
  const r = await timed(GH_API + '/repos/' + g.repo + '/contents/' + P_DIR + name, {headers: ghHead(g.tok, 'application/vnd.github.raw+json'), cache: 'no-store'}, 30000);
  if(r.status === 404) throw new Error('none'); if(!r.ok) throw new Error('net');
  const blob = new Blob([await r.arrayBuffer()], {type: picType(name)}); await picStore(name, blob); return blob;
}
function picLoad(name){   // -> object URL; rejects with 'none' (no copy anywhere) or a network error
  if(PMEM[name]) return Promise.resolve(PMEM[name]);
  return PLOAD[name] || (PLOAD[name] = (async () => picRemember(name, await picFromPhone(name) || await picFromGitHub(name)))().finally(() => { delete PLOAD[name]; }));
}
// The picture on the back of a card. Own pictures are filled in by picFill() once the card is on screen.
function picImg(name){
  if(gifIs(name)) return `<div class="w-img w-gif" data-gif="${esc(name)}"></div>`;
  if(!picIsOwn(name)) return `<img class="w-img" src="img/${esc(name)}" alt="">`;
  return PMEM[name] ? `<img class="w-img" src="${PMEM[name]}" alt="">` : `<div class="w-img w-imgwait" data-own="${esc(name)}"><div class="spin"></div></div>`;
}
function picFill(){
  gifFill();
  document.querySelectorAll('.w-img[data-own]').forEach(async el => {
    const name = el.dataset.own; el.removeAttribute('data-own');
    try{ const url = await picLoad(name); if(!el.isConnected) return; const im = new Image(); im.className = 'w-img'; im.alt = ''; im.src = url; el.replaceWith(im); }
    catch(e){ if(el.isConnected){ el.className = 'w-imgmiss'; el.textContent = e.message === 'none' ? 'This picture was lost. Tap “New picture” to make another.' : 'Picture not loaded: no connection.'; } }
  });
}
// Quietly bring down any pictures this phone is missing (e.g. after a reinstall), so cards show them at once.
async function picWarm(){
  if(typeof WORDS === 'undefined' || !WORDS) return;
  for(const n of [...new Set(WORDS.map(w => w.img).filter(picIsOwn))]){ try{ if(!PMEM[n] && !await picFromPhone(n)) await picFromGitHub(n); }catch(e){ if(e.message !== 'none') return; } }
}
let PIC_UP = false;
async function picRetry(manual){
  const list = picPending(); if(!list.length || PIC_UP) return; if(navigator.onLine === false){ if(manual) toast('No signal'); return; }
  const g = typeof ghCfg === 'function' ? ghCfg() : {};
  if(!g.tok || !g.repo){ if(manual) toast('Connect GitHub backup first (Settings)'); return; }
  PIC_UP = true; let ok = 0, why = '';
  try{
    for(const it of list){
      const put = () => timed(GH_API + '/repos/' + g.repo + '/contents/' + P_DIR + it.name, {method: 'PUT', headers: ghHead(g.tok), cache: 'no-store',
        body: JSON.stringify({message: 'Cymraeg: memory picture for ' + it.cy, content: it.b64})}, 45000);
      let r; try{
        for(let a = 0; a < 4; a++){   // 409 = a backup was being saved at the same moment
          for(let n = 0; n < 60 && GH_BUSY; n++) await new Promise(z => setTimeout(z, 500));
          r = await put(); if(r.status !== 409) break; await new Promise(z => setTimeout(z, 1000 * (a + 1))); }
      }catch(e){ why = 'net'; break; }
      if(r.ok || (r.status === 422 && /sha/i.test(await r.text().catch(() => '')))){ ok++; picSetPending(picPending().filter(x => x.name !== it.name)); continue; }   // 422 = already there
      why = (r.status === 401 || r.status === 403 || r.status === 404) ? 'key' : 'other'; break;
    }
  } finally { PIC_UP = false; }
  if(!why && picPending().length) return picRetry(manual);   // more were chosen while these were going up
  if(why === 'key') toast('Picture kept on this phone, but GitHub refused the backup key. Check Settings → GitHub backup');
  else if(manual) toast(ok ? 'Uploaded ' + ok : why === 'net' ? 'No connection – try again' : 'GitHub upload failed – try later');
  if(typeof settingsOpen === 'function' && settingsOpen()) openSettings();
}
window.addEventListener('online', () => picRetry(false));
(function(){ const u = document.getElementById('wundo'); if(u && !document.getElementById('wpic')) u.insertAdjacentHTML('beforebegin', '<button class="w-picbar" id="wpic" data-picbar hidden onclick="picFromBar()"></button>'); })();
window.addEventListener('load', () => setTimeout(() => picRetry(false).then(picWarm), 4000));

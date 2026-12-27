'use strict';
/* =====================================================================
   Cymraeg · GIFs: small looping cartoons for the memory hooks
   ---------------------------------------------------------------------
   Drawn by Claude (in Claude chats, not with any key), three per word. Each is one line of
   instructions, played by this file. Sources: gifs/src/*.txt → tools/gif_build.mjs → gifs/gifs.json.
   The instruction language is described in gifs/README.md.
   Drawings: OpenMoji (openmoji.org), CC BY-SA 4.0.
   ===================================================================== */
(function(root){
const FACES = ['happy','sad','angry','shock','sleep','dizzy','love','smug','cry','yum','dead','scared'];
const MODS = ['drop','up','inl','inr','pop','outl','outr','outu','outd','gone','to','arc','shake','hop','wob','spin','grow','tilt','squash','pulse','float','is','flip','face','fy','fs','legs','arms','rain','burst','op','show','orbit','blink'];
const SHAPES = {box: 5, ball: 4, line: 6, water: 1, lines: 3, bg: 1, floor: 1, flash: 1, len: 1};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, p) => a + (b - a) * p;
const io = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, out = p => 1 - Math.pow(1 - p, 3);
const back = p => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
const bounce = p => { const n = 7.56, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + .75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + .9375 : n * (p -= 2.625 / d) * p + .984; };

function parse(spec){
  const s = {len: 4.5, bg: '#fff', items: []};
  spec.split(/\s*;\s*/).filter(Boolean).forEach(raw => {
    const t = raw.trim().split(/\s+/), kind = t[0], it = {mods: []};
    let n;
    if(kind in SHAPES){ n = SHAPES[kind]; it.k = kind; it.a = t.slice(1, 1 + n); }
    else if(/^[0-9A-F]{2,}(-[0-9A-F]+)*$/.test(kind)){ n = 3; it.k = 'e'; it.src = kind; it.a = t.slice(1, 4); }
    else throw new Error('unknown item "' + kind + '"');
    if(it.a.length < n) throw new Error('too few numbers in "' + raw + '"');
    if(kind === 'bg'){ s.bg = it.a[0]; return; } if(kind === 'len'){ s.len = +it.a[0]; return; }
    const num = it.k === 'e' ? 3 : {box: 4, ball: 3, line: 4, lines: 3}[kind] || 0;
    for(let i = 0; i < num; i++){ it.a[i] = +it.a[i]; if(!isFinite(it.a[i])) throw new Error('not a number in "' + raw + '"'); }
    t.slice(1 + n).forEach(m => {
      const x = /^([a-z]+)(?::([^@]+))?(?:@([\d.]+)(?:-([\d.]+))?)?$/.exec(m);
      if(!x || !MODS.includes(x[1])) throw new Error('unknown move "' + m + '"');
      const a = x[3] == null ? 0 : +x[3], b = x[4] == null ? (x[3] == null ? 100 : a + 8) : +x[4];
      if(b <= a) throw new Error('bad times "' + m + '"');
      if(x[1] === 'face') String(x[2]).split('>').forEach(f => { if(!FACES.includes(f)) throw new Error('unknown face "' + f + '"'); });
      if((x[1] === 'to' || x[1] === 'arc') && !/^-?[\d.]+,-?[\d.]+$/.test(x[2] || '')) throw new Error('needs x,y: "' + m + '"');
      it.mods.push({m: x[1], v: x[2], a, b, timed: x[3] != null});
    });
    s.items.push(it);
  });
  return s;
}

const K = 'stroke="#111" stroke-linecap="round" stroke-linejoin="round"';
function face(f){   // drawn in a 40 × 40 box centred on 0,0
  const eye = (l, r) => `<circle cx="-9" cy="-4" r="6" fill="#fff" ${K} stroke-width="1.8"/><circle cx="9" cy="-4" r="6" fill="#fff" ${K} stroke-width="1.8"/><circle cx="${-9 + l}" cy="${-4 + r}" r="2.4" fill="#111"/><circle cx="${9 + l}" cy="${-4 + r}" r="2.4" fill="#111"/>`;
  const p = (d, w = 2.2, fill = 'none') => `<path d="${d}" fill="${fill}" ${K} stroke-width="${w}"/>`;
  return {
    happy: eye(.6, -.6) + p('M-9 7Q0 19 9 7Z', 2, '#fff'), sad: eye(-1, 2) + p('M-7 14Q0 6 7 14') + p('M-15 -11L-6 -14M15 -11L6 -14'),
    angry: eye(1, 1) + p('M-8 13Q0 7 8 13') + p('M-16 -14L-4 -9M16 -14L4 -9', 3), shock: eye(0, 0) + `<ellipse cx="0" cy="11" rx="4.5" ry="6" fill="#111"/>` + p('M-14 -15Q-9 -18 -5 -15M14 -15Q9 -18 5 -15'),
    scared: eye(0, 0) + p('M-9 11l3-3 3 3 3-3 3 3 3-3 3 3') + p('M-15 -12L-6 -15M15 -12L6 -15'), sleep: p('M-15 -3Q-9 2 -4 -3M15 -3Q9 2 4 -3', 2.6) + `<ellipse cx="0" cy="10" rx="3" ry="4" fill="#111"/>`,
    dizzy: `<circle cx="-9" cy="-4" r="6.6" fill="#fff" ${K} stroke-width="1.6"/><circle cx="9" cy="-4" r="6.6" fill="#fff" ${K} stroke-width="1.6"/>` + p('M-12 -7l6 6M-6 -7l-6 6M12 -7l-6 6M6 -7l6 6', 2.8) + p('M-8 11q4-5 8 0t8 0'), dead: p('M-13 -8l8 8M-5 -8l-8 8M13 -8l-8 8M5 -8l8 8', 2.8) + p('M-7 11H7') + `<path d="M1 11v6q3 3 6 0v-6z" fill="#F36" ${K} stroke-width="1.6"/>`,
    love: `<path d="M-9 3l-6-6a3.6 3.6 0 0 1 6-4 3.6 3.6 0 0 1 6 4zM9 3l-6-6a3.6 3.6 0 0 1 6-4 3.6 3.6 0 0 1 6 4z" fill="#E22" ${K} stroke-width="1.6"/>` + p('M-8 8Q0 18 8 8Z', 2, '#fff'),
    smug: eye(2, 0) + p('M-14 -11H-4M4 -14L14 -12', 2.6) + p('M-6 11Q3 13 8 6'), cry: eye(0, 2) + p('M-8 15Q0 5 8 15Z', 2, '#fff') + `<path d="M-13 3q-4 8 0 9t2-9M13 3q4 8 0 9t-2-9" fill="#4BF" ${K} stroke-width="1.2"/>`,
    yum: eye(0, -1) + p('M-9 7Q0 17 9 7Z', 2, '#fff') + `<path d="M1 12v6q3.5 4 7 0v-9z" fill="#F36" ${K} stroke-width="1.6"/>`
  }[f];
}
const limb = (x, y, X, Y, foot) => `<path d="M${x} ${y}L${X} ${Y}${foot ? `h${foot}` : ''}" fill="none" ${K} stroke-width="1.5"/>`;

function mount(el, spec, base){
  const s = parse(spec), dir = base || 'gifs/e/';
  const mk = (it, i) => {
    const a = it.a, has = m => it.mods.find(x => x.m === m); let g = '';
    if(it.k === 'e'){ const z = a[2], sw = it.mods.filter(x => x.m === 'is');
      const im = (src, n) => `<image data-im="${n}" href="${dir}${src}.svg" x="${-z / 2}" y="${-z / 2}" width="${z}" height="${z}"${n ? ' style="display:none"' : ''}/>`;
      const body = im(it.src, 0) + sw.map((x, n) => im(x.v, n + 1)).join(''), many = has('rain') || has('burst');
      if(many) return `<g data-i="${i}">${Array.from({length: clamp(+many.v || 8, 1, 24)}, () => `<g data-p>${im(it.src, 0)}</g>`).join('')}</g>`;
      const fc = it.mods.filter(x => x.m === 'face'), k = z / 40 * .62 * (+(has('fs') || {}).v || 1), fy = +(has('fy') || {}).v || 0;
      if(has('legs')) g += `<g data-legs></g>`;
      g += has('flip') ? `<g transform="scale(-1,1)">${body}</g>` : body;
      if(has('arms')) g += `<g data-arms></g>`;
      if(fc.length) g += `<g transform="translate(0,${fy}) scale(${k})">${fc.flatMap(x => x.v.split('>')).map((f, n) => `<g data-f="${n}"${n ? ' style="display:none"' : ''}>${face(f)}</g>`).join('')}</g>`;
    }
    else if(it.k === 'box') g = `<rect x="${-a[2] / 2}" y="${-a[3] / 2}" width="${a[2]}" height="${a[3]}" rx="${Math.min(2.5, a[2] / 4, a[3] / 4)}" fill="${a[4]}" ${K} stroke-width="1.6"/>`;
    else if(it.k === 'ball') g = `<circle r="${a[2]}" fill="${a[3]}" ${K} stroke-width="1.6"/>`;
    else if(it.k === 'line') g = `<path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}" stroke="${a[4]}" stroke-width="${a[5]}" stroke-linecap="round"/>`;
    else if(it.k === 'water') g = `<path data-w fill="${a[0]}" fill-opacity=".72" ${K} stroke-width="1.4"/>`;
    else if(it.k === 'floor') g = `<rect x="-5" y="88" width="110" height="20" fill="${a[0]}" ${K} stroke-width="1.6"/>`;
    else if(it.k === 'flash') g = `<rect width="100" height="100" fill="${a[0]}"/>`;
    else if(it.k === 'lines') g = Array.from({length: 10}, (_, n) => { const r = n * Math.PI / 5; return `<path d="M${Math.cos(r) * a[2] * .36} ${Math.sin(r) * a[2] * .36}L${Math.cos(r) * a[2] * .5} ${Math.sin(r) * a[2] * .5}" ${K} stroke-width="1.8"/>`; }).join('');
    return `<g data-i="${i}">${g}</g>`;
  };
  el.innerHTML = `<svg viewBox="0 0 100 100" class="gif" aria-hidden="true"><rect width="100" height="100" fill="${s.bg}"/>${s.items.map(mk).join('')}</svg>`;
  const nodes = s.items.map((it, i) => el.querySelector(`[data-i="${i}"]`));
  const seed = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

  function at(t){   // t: 0–100
    s.items.forEach((it, i) => {
      const e = nodes[i], a = it.a, isL = it.k === 'line', fixed = ['water', 'floor', 'flash'].includes(it.k) || isL;
      let x = fixed ? 0 : a[0], y = fixed ? 0 : a[1], rot = 0, sx = 1, sy = 1, op = 1, img = 0, fi = 0, fn = 0;
      const cx = isL ? (a[0] + a[2]) / 2 : 0, cy = isL ? (a[1] + a[3]) / 2 : 0;
      it.mods.forEach(m => {
        const on = t >= m.a && t < m.b, p = clamp((t - m.a) / (m.b - m.a), 0, 1), w = t / 100 * s.len * Math.PI * 2, v = +m.v;
        switch(m.m){
          case 'drop': if(t < m.a) op = 0; y -= (y + 40) * (1 - bounce(p)); break;
          case 'up': if(t < m.a) op = 0; y += (140 - y) * (1 - back(p)); break;
          case 'inl': if(t < m.a) op = 0; x -= (x + 40) * (1 - out(p)); break;
          case 'inr': if(t < m.a) op = 0; x += (140 - x) * (1 - out(p)); break;
          case 'pop': { const k = t < m.a ? 0 : Math.max(0, back(p)); sx *= k; sy *= k; } break;
          case 'outl': x -= (x + 45) * p * p; break; case 'outr': x += (145 - x) * p * p; break;
          case 'outu': y -= (y + 45) * p * p; break; case 'outd': y += (145 - y) * p * p; break;
          case 'gone': sx *= 1 - p; sy *= 1 - p; break;
          case 'to': { const [X, Y] = m.v.split(',').map(Number); x = lerp(x, X, io(p)); y = lerp(y, Y, io(p)); } break;
          case 'arc': { const [X, Y] = m.v.split(',').map(Number); x = lerp(x, X, p); y = lerp(y, Y, p) - Math.sin(p * Math.PI) * 24; } break;
          case 'shake': if(on){ x += Math.sin(w * 9) * 1.6; rot += Math.sin(w * 11) * 4; } break;
          case 'hop': if(on){ const h = Math.abs(Math.sin(w * (v || 1.1))); y -= h * 9; sy *= .93 + .1 * h; sx *= 1.07 - .1 * h; } break;
          case 'wob': if(on) rot += Math.sin(w * .9) * (v || 9); break;
          case 'spin': rot += 360 * (v || 1) * (m.timed ? io(p) : p); break;
          case 'grow': { const k = lerp(1, v || 1.5, io(p)); sx *= k; sy *= k; } break;
          case 'tilt': rot += m.timed ? v * io(p) : v; break;   // no times: always at that angle
          case 'squash': if(on){ const k = Math.sin(p * Math.PI); sy *= 1 - .55 * k; sx *= 1 + .4 * k; } break;
          case 'pulse': if(on){ const k = 1 + .1 * Math.sin(w * 1.6); sx *= k; sy *= k; } break;
          case 'float': if(on){ y += Math.sin(w * .5) * 3; x += Math.cos(w * .35) * 1.5; } break;
          case 'orbit': if(on){ x += Math.cos(w * .6) * (v || 12); y += Math.sin(w * .6) * (v || 12) * .5; } break;
          case 'blink': if(!on || Math.sin(w * 3) < 0) op = 0; break;
          case 'show': if(!on) op = 0; break;
          case 'op': op *= v; break;
          case 'is': { const n = it.mods.filter(q => q.m === 'is').indexOf(m) + 1; if(t >= m.a) img = n; } break;
          case 'face': { const f = m.v.split('>'), cut = m.timed ? m.a : 50; fi = f.length > 1 ? (t >= cut ? fn + 1 : fn) : (!m.timed || t >= m.a || !fn ? fn : fi); fn += f.length; } break;
        }
      });
      if(it.k === 'flash'){ const m = it.mods.find(q => q.m === 'show'); if(!m) op = Math.sin(t * 1.6) > .3 ? .8 : 0; }
      e.setAttribute('transform', isL ? `translate(${x + cx},${y + cy}) rotate(${rot}) scale(${sx},${sy}) translate(${-cx},${-cy})` : `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sx.toFixed(3)},${sy.toFixed(3)})`);
      e.style.opacity = op;
      if(it.mods.some(q => q.m === 'is')) e.querySelectorAll('[data-im]').forEach(q => { q.style.display = +q.dataset.im === img ? '' : 'none'; });
      e.querySelectorAll('[data-f]').forEach(q => { q.style.display = +q.dataset.f === fi ? '' : 'none'; });
      const z = a[2] || 0, ph = t / 100 * s.len * Math.PI * 2 * 1.6, L = e.querySelector('[data-legs]'), A = e.querySelector('[data-arms]');
      if(L){ const q = Math.sin(ph) * z * .13, h = z * .38, f = z * .24; L.innerHTML = limb(-z * .12, h * .8, -z * .12 + q, h + f - Math.max(0, q) * .5, z * .08) + limb(z * .12, h * .8, z * .12 - q, h + f - Math.max(0, -q) * .5, z * .08); }
      if(A){ const q = Math.sin(ph) * z * .16; A.innerHTML = limb(-z * .34, 0, -z * .56, -z * .18 + q) + limb(z * .34, 0, z * .56, -z * .18 - q); }
      const rn = it.mods.find(q => q.m === 'rain' || q.m === 'burst');
      if(rn) e.querySelectorAll('[data-p]').forEach((q, n) => {
        const r1 = seed(n + i * 31), r2 = seed(n * 3 + 9 + i), r3 = seed(n * 7 + 5);
        if(rn.m === 'rain'){ const f = ((t / 100 * (1 + Math.floor(r2 * 2)) + r1) % 1), vis = !rn.timed || (t >= rn.a && t < rn.b);
          q.setAttribute('transform', `translate(${(r3 * 100 - x).toFixed(1)},${(f * 130 - 15 - y).toFixed(1)}) rotate(${(f * 200 * (r1 - .5)).toFixed(0)})`); q.style.opacity = vis ? 1 : 0; }
        else { const p = clamp((t - rn.a) / (rn.b - rn.a), 0, 1), an = (n + r1 * .6) / e.children.length * Math.PI * 2, d = out(p) * (28 + r2 * 26);
          q.setAttribute('transform', `translate(${(Math.cos(an) * d).toFixed(1)},${(Math.sin(an) * d + p * p * 14).toFixed(1)}) rotate(${(p * 240 * (r3 - .5)).toFixed(0)})`); q.style.opacity = p <= 0 || p >= 1 ? 0 : p > .75 ? (1 - p) * 4 : 1; }
      });
      const W = e.querySelector('[data-w]');
      if(W){ const to = it.mods.find(q => q.m === 'grow'), l0 = +(it.mods.find(q => q.m === 'fy') || {v: 70}).v, l1 = to ? +to.v : l0; sx = sy = 1;
        const lv = to ? lerp(l0, l1, io(clamp((t - to.a) / (to.b - to.a), 0, 1))) : l0, w = t / 100 * s.len * 5;
        e.setAttribute('transform', ''); let d = `M-5 ${lv}`; for(let X = -5; X <= 105; X += 5) d += `L${X} ${(lv + Math.sin(X * .16 + w) * 1.4).toFixed(1)}`; W.setAttribute('d', d + 'V106H-5Z'); }
    });
  }
  let t0 = null, live = true, was = false;
  const fr = now => { if(!live) return; if(el.isConnected) was = true; else if(was) return; if(t0 == null) t0 = now; at(((now - t0) / 1000 / s.len * 100) % 100); requestAnimationFrame(fr); };
  at(0); if(!root.GIF_STILL) requestAnimationFrame(fr);
  return {at, len: s.len, stop: () => { live = false; }};
}
root.GIF = {parse, mount};
if(typeof module !== 'undefined') module.exports = root.GIF;
})(typeof window !== 'undefined' ? window : globalThis);

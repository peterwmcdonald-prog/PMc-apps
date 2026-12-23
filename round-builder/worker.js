// Finds the loop with the most summits inside a time budget.
// X[a*n+b] is the effort from stop a to stop b. Stops 0..nh-1 are summits, the rest are starting places.
let X, n, nh, xy, now = () => performance.now();
const KMAX = 220;
let rs = 2463534242;
const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
const ri = k => (rnd() * k) | 0;

class Search {
  constructor(set) {                       // set: {cand, must, starts}
    this.set = set; this.tab = new Map(); this.deep = new Map();
    this.c = set.cand; this.must = new Uint8Array(nh); for (const m of set.must) this.must[m] = 1;
    const L = []; for (let i = 0; i < nh; i++) if (this.c[i]) L.push(i); this.L = L; this.K = Math.min(16, L.length - 1);
    this.nb = new Int16Array(nh * 16);     // nearest other chosen summits
    if (this.K > 0) for (const i of L) { const o = L.filter(j => j !== i).map(j => [X[i * n + j] + X[j * n + i], j]).sort((a, b) => a[0] - b[0]); for (let k = 0; k < 16; k++) this.nb[i * 16 + k] = o[k % this.K][1]; }
    this.v = new Int16Array(KMAX + 4); this.pos = new Int16Array(nh);
  }
  cost(s, q, m = q.length) { if (!m) return 0; let t = X[s * n + q[0]] + X[q[m - 1] * n + s]; for (let i = 1; i < m; i++) t += X[q[i - 1] * n + q[i]]; return t; }
  put(s, m, t) {                           // keep the shortest loop found for each start and count
    let b = this.tab.get(s); if (!b) this.tab.set(s, b = { c: new Float32Array(KMAX + 1).fill(1e9), q: [] });
    if (t < b.c[m] - 1e-3) { b.c[m] = t; b.q[m] = this.v.slice(0, m); return true; } return false;
  }
  start(s, cap) {                          // the summits insisted on, in a cheap order; else the nearest summit
    let q = []; for (const f of this.set.must) { let b = 1e9, p = 0; for (let i = 0; i <= q.length; i++) { const a = i ? q[i - 1] : s, c = i < q.length ? q[i] : s, d = X[a * n + f] + X[f * n + c] - (a === c ? 0 : X[a * n + c]); if (d < b) { b = d; p = i; } } q.splice(p, 0, f); }
    if (!q.length) { let b = 1e9, g = -1; for (const f of this.L) { const d = X[s * n + f] + X[f * n + s]; if (d < b) { b = d; g = f; } } if (g >= 0 && b <= cap) q = [g]; } return q;
  }
  anneal(s, q0, cap, its, l0, l1, T0, T1, laps, stop = 1e9) { // T is a share of what one more summit is worth
    const v = this.v, nb = this.nb, must = this.must, c_ = this.c, pos = this.pos; pos.fill(-1); let m = q0.length; if (!m || this.K < 1) { if (m) { v.set(q0); this.put(s, m, this.cost(s, q0)); } return; }
    for (let i = 0; i < m; i++) { v[i] = q0[i]; pos[v[i]] = i; } let t = this.cost(s, v, m); this.put(s, m, t); cap = Math.max(cap, t);
    const sN = s * n, S = i => i < 0 || i >= m ? s : v[i], x = (a, b) => a === b ? 0 : X[a * n + b]; let lam = l0, T = T0 * l0, over = 0;
    const put_ = () => { if (t < (this.tab.get(s).c[m]) - 1e-3) this.put(s, m, t); };
    for (let k = 0; k < its; k++) {
      if (!(k & 255)) { const f = k / its; lam = l0 * Math.pow(l1 / l0, f); T = lam * T0 * Math.pow(T1 / T0, (f * laps) % 1); if (t > stop && ++over > 40) break; if (!(k & 65535)) t = this.cost(s, v, m); }
      const r = rnd(), i = ri(m), a = v[i];
      if (r < .27) {                       // add a neighbour beside i
        const f = nb[a * 16 + ri(16)]; if (pos[f] >= 0 || m >= KMAX) continue; const p = S(i - 1), e = S(i + 1), d1 = x(p, f) + x(f, a) - x(p, a), d2 = x(a, f) + x(f, e) - x(a, e), d = d1 < d2 ? d1 : d2, j = d1 < d2 ? i : i + 1;
        if (t + d <= cap && (d <= lam || rnd() < Math.exp((lam - d) / T))) { v.copyWithin(j + 1, j, m); v[j] = f; m++; for (let z = j; z < m; z++) pos[v[z]] = z; t += d; put_(); }
      } else if (r < .42) {                // drop i
        if (m < 2 || must[a]) continue; const p = S(i - 1), e = S(i + 1), d = x(p, e) - x(p, a) - x(a, e);
        if (d + lam <= 0 || rnd() < Math.exp(-(d + lam) / T)) { v.copyWithin(i, i + 1, m); m--; pos[a] = -1; for (let z = i; z < m; z++) pos[v[z]] = z; t += d; put_(); }
      } else if (r < .60) {                // swap i for an unused neighbour, placed at the best nearby spot
        if (must[a]) continue; const f = nb[a * 16 + ri(16)]; if (pos[f] >= 0) continue; const p = S(i - 1), e = S(i + 1), d = x(p, f) + x(f, e) - x(p, a) - x(a, e);
        if (t + d <= cap && (d <= 0 || rnd() < Math.exp(-d / T))) { v[i] = f; pos[a] = -1; pos[f] = i; t += d; if (d < 0) put_(); }
      } else if (r < .82) {                // move a run of 1 to 3 beside a neighbour
        if (m < 4) continue; const w = 1 + ri(3), j = Math.min(m, i + w), len = j - i, g = nb[(rnd() < .5 ? a : v[j - 1]) * 16 + ri(16)], pg = pos[g]; if (pg < 0 || (pg >= i && pg < j)) continue;
        const b = v[j - 1], p = S(i - 1), e = S(j), out = x(p, e) - x(p, a) - x(b, e); let at = rnd() < .5 ? pg : pg + 1; if (at === i || at === j) continue; if (at > i && at < j) continue;
        const l = S(at - 1), h = S(at), rv = rnd() < .5; let ex = 0; if (rv) for (let z = i; z < j - 1; z++) ex += X[v[z + 1] * n + v[z]] - X[v[z] * n + v[z + 1]];
        const d = out + ex + (rv ? x(l, b) + x(a, h) : x(l, a) + x(b, h)) - x(l, h);
        if (t + d <= cap && (d <= 0 || rnd() < Math.exp(-d / T))) { const R = v.slice(i, j); if (rv) R.reverse(); if (at > j) { v.copyWithin(i, j, at); v.set(R, at - len); } else { v.copyWithin(at + len, at, i); v.set(R, at); } const lo = Math.min(i, at), hi = Math.max(j, at); for (let z = lo; z < hi; z++) pos[v[z]] = z; t += d; if (d < 0) put_(); }
      } else {                             // reverse a stretch between i and a neighbour
        if (m < 3) continue; const g = nb[a * 16 + ri(16)], pg = pos[g]; let i0, j0; if (pg < 0) { const z = ri(m); i0 = Math.min(i, z); j0 = Math.max(i, z); } else if (pg > i) { i0 = i + 1; j0 = pg; } else { i0 = pg; j0 = i - 1; } if (i0 >= j0) continue;
        const p = S(i0 - 1), e = S(j0 + 1); let d = x(p, v[j0]) + x(v[i0], e) - x(p, v[i0]) - x(v[j0], e); if (d > 2) continue; for (let z = i0; z < j0; z++) d += X[v[z + 1] * n + v[z]] - X[v[z] * n + v[z + 1]];
        if (t + d <= cap && (d <= 0 || rnd() < Math.exp(-d / T))) { v.subarray(i0, j0 + 1).reverse(); for (let z = i0; z <= j0; z++) pos[v[z]] = z; t += d; if (d < 0) put_(); }
      }
    }
  }
  at(s, B) { const b = this.tab.get(s); if (!b) return null; for (let m = KMAX; m > 0; m--) if (b.c[m] <= B + 1e-3) return { s, q: b.q[m], c: b.c[m], m }; return null; }
  reroot(B) {                              // a good loop from one start may be better still from another
    const T = []; for (const s of this.set.starts) { const r = this.at(s, B * 1.03); if (r) T.push(r); } T.sort((a, b) => b.m - a.m || a.c - b.c);
    for (const r of T.slice(0, 12)) for (const s of this.set.starts) { if (s === r.s) continue; const q = r.q, m = r.m; let b = 1e9, p = 0, base = 0; for (let i = 0; i < m; i++) { const a = q[(i + m - 1) % m], e = q[i], l = a === e ? 0 : X[a * n + e], d = X[a * n + s] + X[s * n + e] - l; base += l; if (d < b) { b = d; p = i; } } if (base + b > B * 1.06) continue; for (let i = 0; i < m; i++) this.v[i] = q[(i + p) % m]; this.put(s, m, base + b); }
  }
  // the best loop from s that fits B when walked the way asked for: 1 clockwise, -1 anticlockwise
  facing(s, B, dir) {
    const b = this.tab.get(s); if (!b) return null; for (let m = KMAX; m > 0; m--) { if (b.c[m] > B + .8) continue; let q = b.q[m], c = b.c[m], a = 0, p = s; for (let i = 0; i <= m; i++) { const e = i < m ? q[i] : s; a += xy[p * 2] * xy[e * 2 + 1] - xy[e * 2] * xy[p * 2 + 1]; p = e; } if (a * dir > 0) { q = q.slice().reverse(); c = this.cost(s, q); } if (c <= B + 1e-3) return { s, q, c, m }; } return null;
  }
  faced(B, dir) { const o = []; for (const s of this.set.starts) { const r = this.facing(s, B, dir); if (r) o.push(r); } return o.sort((a, b) => b.m - a.m || a.c - b.c); }
  spread(R, k) {                           // the best loops that are not nearly the same loop
    const o = [], sets = []; for (const r of R) { if (o.includes(r.s)) continue; if (sets.some(z => { let c = 0; for (const f of r.q) if (z.has(f)) c++; return c > .7 * Math.min(r.m, z.size); })) continue; o.push(r.s); sets.push(new Set(r.q)); if (o.length >= k) break; }
    for (const r of R) { if (o.length >= Math.min(k, 3)) break; if (!o.includes(r.s)) o.push(r.s); } return o;
  }
  seed(q, s) {                             // a ready-made loop, with any summits insisted on slotted in
    if (this.set.must.length) { q = q.slice(); for (const f of this.set.must) { if (q.includes(f)) continue; let b = 1e9, p = 0; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], e = q[i], d = X[a * n + f] + X[f * n + e] - (a === e ? 0 : X[a * n + e]); if (d < b) { b = d; p = i; } } q.splice(p, 0, f); } if (q.length > KMAX) return; }
    this.root(q, s);
  }
  fresh(s, B) {                            // begin again somewhere else: a random summit within reach
    if (this.set.must.length) return this.start(s, 1e9); for (let k = 0; k < 40; k++) { const f = this.L[ri(this.L.length)]; if (X[s * n + f] + X[f * n + s] < B * .7) return [f]; } return this.start(s, B);
  }
  cut(q) {                                 // lose a stretch of the loop, to be regrown
    const m = q.length, len = Math.max(1, (m * (.25 + .35 * rnd())) | 0), i = ri(m), o = []; for (let k = 0; k < m; k++) if (((k - i + m) % m) >= len || this.must[q[k]]) o.push(q[k]); return o.length ? o : [...q];
  }
  root(q, s) { const m = q.length; let b = 1e9, p = 0, base = 0; for (let i = 0; i < m; i++) { const a = q[(i + m - 1) % m], e = q[i], l = a === e ? 0 : X[a * n + e], d = X[a * n + s] + X[s * n + e] - l; base += l; if (d < b) { b = d; p = i; } } for (let i = 0; i < m; i++) this.v[i] = q[(i + p) % m]; this.put(s, m, base + b); }
  rank(B) { const o = []; for (const s of this.set.starts) { const r = this.at(s, B); if (r) o.push(r); } return o.sort((a, b) => b.m - a.m || a.c - b.c); }
  lam(s, m) { const b = this.tab.get(s); let j = m; while (j < KMAX && b.c[j + 1] < 1e8 && j < m + 4) j++; const i = Math.max(1, m - 4); return j > i && b.c[i] < 1e8 ? Math.min(26, Math.max(.4, (b.c[j] - b.c[i]) / (j - i))) : 4; }
  // work in short slices so a new request can cut in; tell() reports the best so far
  async run(B, ms, tell, live) {
    const S = this.set.starts, cap = B * 1.45 + 6, t0 = now(), gap = () => new Promise(r => setTimeout(r)); let last = t0; const pause = async () => { if (now() - last > 60) { await gap(); last = now(); } return live(); };
    const todo = S.filter(s => (this.deep.get(s) || 0) < B * .97), its = Math.max(50000, Math.min(500000, 3500000 / Math.max(1, S.length))); let k = 0;
    for (const s of todo) { const r = this.at(s, B * .8); if (!r || S.length < 12) this.anneal(s, this.start(s, cap), cap, its, .5, 26, .22, .035, 5, B * 1.25); if (r) this.anneal(s, r.q, cap, its / 2, 1, 26, .2, .03, 4, B * 1.25); this.deep.set(s, B); if (!await pause()) return; if (++k % 6 === 0) tell(this.rank(B), .5 * k / todo.length); }
    this.reroot(B); tell(this.rank(B), .5); let round = 0; const t1 = now(), left = Math.max(400, ms - (t1 - t0));
    while (now() - t1 < left) { const T = this.rank(cap), near = this.rank(B), w = this.spread([...near, ...T], round < 1 ? 12 : round < 3 ? 7 : 4); for (const s of w) { const r = this.at(s, round % 2 ? cap : B) || this.at(s, cap); if (!r) continue; const l = this.lam(s, r.m), z = round % 3; if (round % 5 === 3) { this.anneal(s, this.fresh(s, B), cap, 330000, .5, 26, .22, .035, 5, B * 1.25); if (!await pause()) return; continue; } if (round % 5 === 4) { for (let k = 0; k < 4; k++) this.anneal(s, this.cut(r.q), cap, 60000, l * .7, l * 1.8, .15, .02, 1); if (!await pause()) return; continue; } this.anneal(s, r.q, cap, 160000, l * [.8, .6, .45][z], l * [1.4, 1.6, 2][z], [.12, .2, .28][z], .02, 1); if (!await pause()) return; if (now() - t1 > left) break; } this.reroot(B); tell(this.rank(B), Math.min(.99, .5 + .5 * (now() - t1) / left)); round++; if (!w.length) break; }
    tell(this.rank(B), 1);
  }
}
if (typeof self !== 'undefined' && typeof process === 'undefined') {
  let job = 0, S = null, key = '';
  onmessage = async e => {
    const d = e.data; if (d.X) { X = d.X; n = d.n; nh = d.nh; xy = d.xy; return; }
    const id = job = d.id; if (d.key !== key) { key = d.key; S = new Search({ cand: d.cand, must: d.must, starts: d.starts }); for (const q of d.seeds || []) for (const s of d.starts) S.seed(q, s); }
    const need = d.must.length ? Math.min(...d.starts.map(s => { const q = S.start(s, 1e9); return S.cost(s, q); })) : 0;
    const tell = (_, f) => { if (id !== job) return; const R = S.faced(d.B, d.dir); postMessage({ id, f, need, peek: d.peek, B: d.B, best: R[0] ? { s: R[0].s, q: [...R[0].q], c: R[0].c } : null, next: R[0] ? Math.min(...R.map(r => S.tab.get(r.s).c[R[0].m + 1])) : 0, starts: R.map(r => ({ s: r.s, m: r.m, c: r.c, q: [...r.q] })) }); };
    tell(S.rank(d.B), 0); if (d.peek) return; await S.run(d.B, d.ms, tell, () => id === job);
  };
} else module.exports = { Search, set(x, a, b) { X = x; n = a; nh = b; } };

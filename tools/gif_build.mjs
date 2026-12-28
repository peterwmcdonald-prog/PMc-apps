// Build gramadeg/gifs/gifs.json from gramadeg/gifs/src/*.txt and copy in the drawings it needs.
//   node tools/gif_build.mjs <openmoji package folder>      (npm pack openmoji; tar xzf openmoji-*.tgz → ./package)
// Stops with a list of every mistake: unknown words, more than three per word or none, unknown emoji or moves.
import fs from 'fs'; import path from 'path'; import {createRequire} from 'module'; import {createHash} from 'crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../gramadeg'), om = process.argv[2];
const {parse} = createRequire(import.meta.url)(path.join(root, 'gif.js'));
const list = JSON.parse(fs.readFileSync(path.join(om, 'data/openmoji.json'))), key = s => s.replace(/\uFE0F/g, '');
const hex = new Map(list.map(x => [key(x.emoji), x.hexcode])), names = new Map(list.map(x => [x.annotation, x.hexcode]));
const words = new Map(JSON.parse(fs.readFileSync(path.join(root, 'vocab.json'))).cards.map(c => [c.id, c.cy]));
const outp = {}, used = new Set(), bad = [];
const em = (s, where) => { const h = hex.get(key(s)) || names.get(s.replace(/_/g, ' ')); if(!h) bad.push(where + ': no drawing for ' + s); else used.add(h); return h || '1F600'; };
const SH = new Set(['box', 'ball', 'line', 'water', 'lines', 'bg', 'floor', 'flash', 'len']);
for(const f of fs.readdirSync(path.join(root, 'gifs/src')).filter(f => f.endsWith('.txt')).sort()){
  let id = null;
  fs.readFileSync(path.join(root, 'gifs/src', f), 'utf8').split('\n').forEach((l, n) => {
    const at = f + ':' + (n + 1); l = l.trim(); if(!l || l.startsWith('//')) return;
    const h = /^(V\d{4}|A\d{4})\b\s*(.*)$/.exec(l);
    if(h){ id = h[1]; if(!words.has(id)) bad.push(at + ': unknown word ' + id); else if(h[2] && h[2] !== words.get(id)) bad.push(`${at}: ${id} is "${words.get(id)}", not "${h[2]}"`); if(outp[id]) bad.push(at + ': ' + id + ' is already done'); outp[id] = []; return; }
    const i = l.indexOf('||'); if(i < 0 || !id){ bad.push(at + ': expected "caption || drawing"'); return; }
    const spec = l.slice(i + 2).trim().split(/\s*;\s*/).filter(Boolean).map(it => { const t = it.split(/\s+/); if(!SH.has(t[0])) t[0] = em(t[0], at);
      return t.map(x => x.startsWith('is:') ? x.replace(/^is:([^@]+)/, (_, e) => 'is:' + em(e, at)) : x).join(' '); }).join(';');
    try{ parse(spec); }catch(e){ bad.push(at + ': ' + e.message); }
    outp[id].push([l.slice(0, i).trim(), spec]);
  });
}
for(const [id, a] of Object.entries(outp)) if(a.length < 1 || a.length > 3) bad.push(`${id}: ${a.length} GIFs, needs 1 to 3`);
// The lock: GIFs on Peter's own cards never change unless he says so. tools/gif_lock.py writes the list.
const lf = path.join(root, 'gifs/locked.txt');
if(fs.existsSync(lf)) for(const l of fs.readFileSync(lf, 'utf8').split('\n')){ const m = /^(V\d{4}|A\d{4}) ([0-9a-f]{12})/.exec(l); if(!m) continue;
  const g = (outp[m[1]] || [])[0], h = g && createHash('sha1').update(g[0] + '||' + g[1]).digest('hex').slice(0, 12);
  if(h !== m[2]) bad.push(`${m[1]} ${words.get(m[1])}: LOCKED. This GIF is on Peter's card, so it can't change. If he asked for a new one, take its line out of gifs/locked.txt first.`); }
if(bad.length){ console.error(bad.join('\n')); process.exit(1); }
for(const h of used){ const to = path.join(root, 'gifs/e', h + '.svg'); if(!fs.existsSync(to)) fs.copyFileSync(path.join(om, 'color/svg', h + '.svg'), to); }
fs.writeFileSync(path.join(root, 'gifs/gifs.json'), JSON.stringify(outp));
console.log('Every GIF is now marked rough until tools/gif_check.py has passed it.');
console.log(`${Object.keys(outp).length} words, ${Object.values(outp).flat().length} GIFs, ${used.size} drawings`);

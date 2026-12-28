"""Lock the GIFs that are on Peter's own cards, so no later batch can change them, and list the ones he binned.
   python3 tools/gif_lock.py <pmc-data/cymraeg/backup.json>        run this BEFORE writing any batch"""
import json,sys,os,re,hashlib
top=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg/'); W=json.load(open(sys.argv[1]))['words']
G=json.load(open(top+'gifs/gifs.json')); V={c['id']:c['cy'] for c in json.load(open(top+'vocab.json'))['cards']}; bad=W.get('gifbad') or {}
own={'V0239','V0833','V0835','V0841'}; gd=W.get('gifd') or {}
def his(i):    # before the 28 Dec 2026 tidy-up the app put GIFs on by itself: those are not his picks
    return bool(W.get('gifClick')) or i in own or bool(gd.get(i) and not gd[i].endswith('.svg'))
pick={i for i,e in W['ed'].items() if re.match(r'gif:',e.get('img') or '') and i in G and his(i)}
f=top+'gifs/locked.txt'; old={}
if os.path.exists(f): old={l.split()[0]:l.rstrip() for l in open(f) if re.match(r'[VA]\d{4} ',l)}
binned={i for i in bad if i in G and bad[i]==G[i][0][0]}
for i in binned: old.pop(i,None)
for i in pick-set(old)-binned: old[i]=f"{i} {hashlib.sha1((G[i][0][0]+'||'+G[i][0][1]).encode()).hexdigest()[:12]} {V[i]}"
open(f,'w').write("# GIFs on Peter's own cards. gif_build.mjs refuses to change these. Made by tools/gif_lock.py.\n"+''.join(old[i]+'\n' for i in sorted(old)))
print(len(old),'locked. He binned, redraw these first:',', '.join(f'{i} {V[i]}' for i in sorted(binned)) or 'none')

"""Lock the GIFs that are on Peter's own cards, so no later batch can change them, and list the ones he binned.
   python3 tools/gif_lock.py <pmc-data/cymraeg/backup.json>        run this BEFORE writing any batch"""
import json,sys,os,re,hashlib
top=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg/'); W=json.load(open(sys.argv[1]))['words']
G=json.load(open(top+'gifs/gifs.json')); V={c['id']:c['cy'] for c in json.load(open(top+'vocab.json'))['cards']}; rate=W.get('gifrate') or {}   # {id: [caption, 1 or -1, why, day]}
own={'V0239','V0833','V0835','V0841'}; gd=W.get('gifd') or {}
def his(i):    # before the 28 Dec 2026 tidy-up the app put GIFs on by itself: those are not his picks
    return bool(W.get('gifClick')) or i in own or bool(gd.get(i) and not gd[i].endswith('.svg'))
pick={i for i,e in W['ed'].items() if re.match(r'gif:',e.get('img') or '') and i in G and his(i)}
f=top+'gifs/locked.txt'; old={}
if os.path.exists(f): old={l.split()[0]:l.rstrip() for l in open(f) if re.match(r'[VA]\d{4} ',l)}
live={i:r for i,r in rate.items() if i in G and r[0]==G[i][0][0]}   # a rating is about one version; the lock covers version 1, where gif_add.py keeps his pick
binned={i for i,r in live.items() if r[1]<0}; pick|={i for i,r in live.items() if r[1]>0}
for i in binned: old.pop(i,None)
for i in pick-set(old)-binned: old[i]=f"{i} {hashlib.sha1((G[i][0][0]+'||'+G[i][0][1]).encode()).hexdigest()[:12]} {V[i]}"
open(f,'w').write("# GIFs on Peter's own cards. gif_build.mjs refuses to change these. Made by tools/gif_lock.py.\n"+''.join(old[i]+'\n' for i in sorted(old)))
print(len(old),'locked (on his cards, or 👍)')
print(len(binned),'👎 to redraw first:'); [print(f"  {i} {V[i]} = {live[i][2] or 'no reason given'} | was: {G[i][0][0]}") for i in sorted(binned)]
old_bad=[r[2] for r in rate.values() if r[1]<0 and r[2]]
if old_bad:
    from collections import Counter; print('His reasons so far:',Counter(old_bad).most_common(8))

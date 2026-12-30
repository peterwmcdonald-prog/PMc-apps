"""gifs/scenes/gNN.txt (one short line per word) -> gifs/src/batch-1NN.txt. Then run gif_build.mjs. See gifs/README.md."""
import sys,glob,re; sys.path.insert(0,__file__.rsplit('/',1)[0]); import gif_scenes as eng
top=__file__.rsplit('/',1)[0]+'/../gramadeg/'; root=top+'gifs/src/'
allids=set()
import os
for f in glob.glob(root+'batch-*.txt'):
    if 100<=int(re.search(r'-(\d+)',f)[1])<200: os.remove(f)
for f in sorted(glob.glob(top+'gifs/scenes/g*.txt')):
    out,er=eng.build(open(f)); print(f,len(out),er)
    dup=allids&set(out); allids|=set(out)
    if dup: print('DUP',dup)
    import json; V={c['id']:c['cy'] for c in json.load(open(top+'vocab.json'))['cards']}
    n=re.search(r'g(\d+)',f)[1]
    open(root+f'batch-{100+int(n)}.txt','w').write('// 27 Dec 2026, set pieces (tools/gif_scenes.py)\n'+'\n'.join(f'{i} {V[i]}\n{c} || {s}' for i,(c,s) in out.items())+'\n')
for f in glob.glob(root+'batch-*.txt'):
    if 100<=int(re.search(r'-(\d+)',f)[1])<200: continue
    o=[];sk=False
    for l in open(f).read().split('\n'):
        if re.match(r'^V\d{4}\b',l): sk=l[:5] in allids
        if not sk:o.append(l)
    open(f,'w').write('\n'.join(o))

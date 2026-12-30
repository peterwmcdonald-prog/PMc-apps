"""Put new versions in.   python3 tools/gif_add.py <new.txt> <pmc-data/cymraeg/backup.json> <openmoji package folder>
new.txt has one version per line:   V0866 caption || drawing      (up to three lines a word, best first)
Keeps, in first place, a version that is on his card, 👍 or locked. Never brings back one he turned down. Everything else for that word is replaced. Then builds, checks and locks."""
import json,sys,os,re,glob,subprocess
here=os.path.dirname(os.path.abspath(__file__)); top=here+'/../gramadeg/'; W=json.load(open(sys.argv[2]))['words']
G=json.load(open(top+'gifs/gifs.json')); C={c['id']:c for c in json.load(open(top+'vocab.json'))['cards']}
new={}
for n,l in enumerate(open(sys.argv[1]),1):
    l=l.strip()
    if not l or l.startswith('//'): continue
    m=re.match(r'(V\d{4}) (.+? \|\| .+)$',l)
    if not m or m[1] not in C: sys.exit(f'line {n}: not understood: {l[:80]}')
    new.setdefault(m[1],[]).append(m[2])
src={}   # the source line of every version, by word
files=sorted(glob.glob(top+'gifs/src/batch-*.txt'))
for f in files:
    i=None
    for l in open(f):
        m=re.match(r'^(V\d{4})\b',l)
        if m: i=m[1]
        elif i and '||' in l: src.setdefault(i,[]).append(l.strip())
locked={l.split()[0] for l in open(top+'gifs/locked.txt') if l[:1] in 'VA'}
def no(i): return {x[0] for x in (W.get('gifno') or {}).get(i,[])}|({W['gifrate'][i][0]} if i in (W.get('gifrate') or {}) and W['gifrate'][i][1]<0 else set())
out={}
for i,v in new.items():
    keep=[]; bad=no(i); img=re.match(r'gif:\w+:(\d)',(W['ed'].get(i) or {}).get('img') or ''); up=(W.get('gifrate') or {}).get(i)
    for n,s in enumerate(src.get(i,[])):
        c=s.split('||')[0].strip()
        if c not in bad and ((img and int(img[1])==n) or (up and up[1]>0 and up[0]==c) or (i in locked and n==0)): keep.append(s)
    v=[s for s in v if s.split('||')[0].strip() not in bad]; out[i]=(keep+v)[:3]
for f in glob.glob(top+'gifs/scenes/g*.txt'):
    t=open(f).read().split('\n'); k=[x for x in t if 'V'+x[:4] not in new]
    if k!=t: open(f,'w').write('\n'.join(k))
for f in files:
    o=[]; sk=False; t=open(f).read()
    for l in t.split('\n'):
        if re.match(r'^V\d{4}\b',l): sk=l[:5] in new
        if not sk: o.append(l)
    if '\n'.join(o)!=t: open(f,'w').write('\n'.join(o))
nums=[int(re.search(r'-(\d+)',f)[1]) for f in files]; b=max(n for n in nums if n<100 or n>=200)+1; b=200 if b==100 else b
open(top+f'gifs/src/batch-{b:03d}.txt','w').write(''.join(f"{i} {C[i]['cy']}\n"+'\n'.join(v)+'\n' for i,v in out.items()))
vf=top+'gifs/verdicts.txt'; t=[x for x in open(vf).read().rstrip('\n').split('\n') if x[:5] not in new]; open(vf,'w').write('\n'.join(t+[f"{i} pass {C[i]['cy']}" for i in out])+'\n')
for c in(['python3',here+'/gif_put.py'],['node',here+'/gif_build.mjs',sys.argv[3]],['python3',here+'/gif_check.py',sys.argv[3]],['python3',here+'/gif_lock.py',sys.argv[2]]):
    r=subprocess.run(c,capture_output=True,text=True); print(os.path.basename(c[1]),'|',(r.stdout+r.stderr).strip().split('\n')[-1][:300] if r.returncode or 'lock' not in c[1] else r.stdout.split('\n')[0])
    if r.returncode: print(r.stdout[-1500:],r.stderr[-1500:]); sys.exit('Stopped: fix the line and run it again (git checkout gramadeg/gifs first)')
print(len(out),'words,',sum(map(len,out.values())),'versions')

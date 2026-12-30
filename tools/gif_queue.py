"""What to draw next.   python3 tools/gif_queue.py <pmc-data/cymraeg/backup.json> [how many=15] [down]
Order: words where he turned every version down; then words he has started, most missed first, with fewer than 3 versions; then the rest.
'down' lists only the first group. Prints everything needed to write three new versions."""
import json,sys,os,re,collections
top=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg/'); W=json.load(open(sys.argv[1]))['words']; N=int(sys.argv[2]) if len(sys.argv)>2 else 15; only='down' in sys.argv
G=json.load(open(top+'gifs/gifs.json')); C={c['id']:dict(c) for c in json.load(open(top+'vocab.json'))['cards']}
for i,e in W['ed'].items():
    if i in C: C[i].update({k:v for k,v in e.items() if k!='img'})
no=collections.defaultdict(dict)
for i,l in (W.get('gifno') or {}).items():
    for x in l: no[i][x[0]]=x[1] or ''
rate=W.get('gifrate') or {}
for i,r in rate.items():
    if r[1]<0: no[i].setdefault(r[0],r[2] or '')
up={i for i,r in rate.items() if r[1]>0}; miss=collections.Counter(e[1][:5] for e in W['log'] if e[2]==1); started={k[:5] for k in W['c']}
proven={l.split()[0] for l in open(top+'gifs/verdicts.txt') if len(l.split())>1 and l.split()[1]=='pass'}
def live(i): return [g[0] for g in G.get(i,[]) if g[0] not in no[i]]
down=[i for i in no if i in C and i in G and not live(i)]
rest=[i for i in C if i not in down and i not in up and not (i in proven and len(live(i))>=2) and C[i].get('status')!='Dropped']
rest.sort(key=lambda i:(i not in started,-miss[i],i))
q=sorted(down,key=lambda i:-miss[i])+([] if only else rest)
print(f"{len(down)} turned down completely, {len(rest)} others to do ({sum(i in started for i in rest)} of them started). Showing {min(N,len(q))}.\n")
for i in q[:N]:
    c=C[i]; print(f"{i} {c['cy']} = {c['en']}"+(f" ({c['sense']})" if c.get('sense') else '')+(' | FEMININE: the word itself is a she' if c.get('g')=='f' else '')+f" | missed {miss[i]}")
    for k in('hook','notes','exCy'):
        if c.get(k): print(f"   {k}: {c[k]}")
    for t,y in no[i].items(): print(f"   HE TURNED DOWN: {t}"+(f"  because: {y}" if y else ''))
    for g in live(i): print(f"   now: {g}")

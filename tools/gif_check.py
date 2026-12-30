"""The gate every memory GIF must pass before the app says "GIF ready". See gifs/README.md, "The method".
   pip install espeakng-loader phonemizer-fork
   python3 tools/gif_check.py <openmoji package folder>            marks each GIF ready or rough in gifs/gifs.json
   python3 tools/gif_check.py <openmoji package folder> V0274 ...  shows the working for those words
A GIF passes if   1 SOUND  the English sound-alike in its caption (IN CAPITALS) is close to the Welsh, by phonetics
                  2 SEEN   that sound-alike is drawn in the scene
or if it is on Peter's own card (gifs/locked.txt), or gifs/verdicts.txt says so:
  V0088 looked   someone watched it from start to finish with the caption covered and it works (still needs 1 SOUND)
  V0376 link     watched too, and the sound-alike is a real relative of the Welsh (awr = HOUR inside oriawr), so 1 SOUND isn't needed
  V0088 rough    it doesn't work, whatever the machine says"""
import json,os,re,sys,itertools
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except Exception: pass
from phonemizer.backend import EspeakBackend
top=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg/')
om=sys.argv[1]; want=sys.argv[2:]
G=json.load(open(top+'gifs/gifs.json')); V={c['id']:c for c in json.load(open(top+'vocab.json'))['cards']}
OM={}
for x in json.load(open(om+'/data/openmoji.json')):
    OM[x['hexcode']]=set(re.findall(r'[a-z]+',(x['annotation']+' '+x.get('tags','')+' '+x.get('openmoji_tags','')).lower()))
ALLNAMES=set().union(*OM.values())
SYN=json.load(open(top+'gifs/synonyms.json')) if os.path.exists(top+'gifs/synonyms.json') else {}   # sound-alike -> other names for its drawing
# --- phonetics: IPA to coarse sounds. Southern Welsh: ɨ = i, short ø = ɪ
VOW={'a':'a','ɑ':'a','æ':'a','ʌ':'u','ə':'u','ɐ':'u','ɜ':'e','e':'e','ɛ':'e','i':'i','ɨ':'i','ɪ':'i','ø':'i','y':'i','o':'o','ɔ':'o','ɒ':'o','u':'w','ʊ':'w','ᵻ':'i'}
CON={'ɬ':'l','x':'k','ç':'k','χ':'k','ð':'T','θ':'T','ʃ':'S','ʒ':'S','ɡ':'g','ɹ':'r','ɾ':'r','r':'r','ŋ':'n','j':'j','w':'w'}
NEAR={frozenset(p):c for p,c in (('kg',.4),('td',.4),('pb',.4),('fv',.3),('sz',.2),('sS',.4),('Td',.5),('Tt',.6),('Tf',.5),('Ts',.6),('mn',.4),('ai',.8),('ae',.5),('ei',.5),('ou',.4),('ow',.5),('uw',.4),('ua',.4),('ue',.4),('ui',.6),('ao',.5),('lr',.7),('ji',.3),('Tv',.6),('vb',.5),('vw',.6))}
def seg(ipa):
    out=[]; st=False
    for ch in ipa:
        if ch=='ˈ': st=True; continue
        if ch in VOW: out.append((VOW[ch],st)); st=False
        elif ch=='h': continue
        elif ch.isalpha() and ch!='ː': out.append((CON.get(ch,ch),False))
    return out
isv=lambda c:c in 'aeiouw'
def dist(W,E):
    """cost of laying the English over the best stretch of the Welsh (free start and end in the Welsh)"""
    n,m=len(W),len(E); D=[[0]*(m+1) for _ in range(n+1)]; S=[[i]*(m+1) for i in range(n+1)]
    for j in range(1,m+1): D[0][j]=D[0][j-1]+.8; S[0][j]=0
    for i in range(1,n+1):
        for j in range(1,m+1):
            a,b=W[i-1],E[j-1]; c=0 if a[0]==b[0] else NEAR.get(frozenset(a[0]+b[0]),1.1 if isv(a[0])==isv(b[0]) else 1.6)
            if a[1] and c: c*=1.6                        # the stressed vowel matters most
            D[i][j],S[i][j]=min((D[i-1][j-1]+c,S[i-1][j-1]),(D[i-1][j]+.7,S[i-1][j]),(D[i][j-1]+.7,S[i][j-1]))
    e=min(range(n+1),key=lambda i:D[i][m]); return D[e][m],S[e][m],e
def sound(W,E):
    if len(E)<2: return .5 if E and W and isv(E[0][0]) and W[0][0]==E[0][0] else 0     # WHO in hwyr: one sound, but it opens the word
    c,a,b=dist(W,E); fit=max(0,1-c/len(E)); cov=(b-a)/len(W); stressed=any(s for _,s in W[a:b])
    return round(fit*(min(1,.45+.75*cov))*(1 if stressed else .75),2)
STOP=set('THE AND YOU ITS ARE FOR WITH NOT HIS HER HAS HAVE THAT THIS WHAT ALL ONE TWO THREE OUT BUT WAS HIM SHE HEY ARGH OOH AHH YAY WOW MORE'.split())
stem=lambda w:re.sub(r'(ING|ED|ES|S|LY|ER)$','',w) if len(w)>4 else w
def soundwords(i,cap):
    c=V[i]; mean={stem(w) for w in re.findall(r"[A-Z]+",(c['en']+' '+(c.get('sense') or '')).upper()) if len(w)>1}
    body=re.sub(r"^([^:]{1,40}): *\"?[A-Za-z'’ -]*?[A-Za-z'’]+-[A-Za-z'’-]+",' ',cap)   # the respelling after the colon (KUV-riv) is not an English word
    body=re.sub(r"^([^:]{1,40}): [A-Z'’]+(?=[.,])",lambda m:' ' if m.group(0).split(': ')[1].lower() not in ALLNAMES else m.group(0),body)
    body=re.sub(r"\b([A-Z]+)-([A-Z]+)\b",r"\1\2",body); body=re.sub(r"\b[a-zA-Z'’]*-[A-Za-z'’-]+",' ',body)
    caps=re.findall(r"[A-Z][A-Z'’]+",body); 
    full=[w for w in caps if w not in STOP or w in SYN]; return [w for w in dict.fromkeys(full) if stem(w) not in mean], [w for w in dict.fromkeys(full) if stem(w) in mean]
def seen(w,tags):
    names={w.lower(),stem(w).lower()}|{x for n in (w,stem(w)) for x in SYN.get(n,[])}
    return any(n in tags or n+'s' in tags for n in names)
verd={}
p=top+'gifs/verdicts.txt'
if os.path.exists(p):
    for l in open(p):
        t=l.split('#')[0].split()
        if len(t)>1: verd[t[0]]=t[1]
lock=set()
if os.path.exists(top+'gifs/locked.txt'): lock={l.split()[0] for l in open(top+'gifs/locked.txt') if re.match(r'[VA]\d{4} ',l)}
ids=want or sorted(G); cyb=EspeakBackend('cy',with_stress=True); enb=EspeakBackend('en-gb',with_stress=True)
WI=dict(zip(ids,cyb.phonemize([V[i]['cy'].split(' / ')[0] for i in ids]))); cand={i:soundwords(i,G[i][0][0])[0] for i in ids}; same={i:soundwords(i,G[i][0][0])[1] for i in ids}
words=sorted({w for d in (cand,same) for c in d.values() for w in c}); EI=dict(zip(words,enb.phonemize([w.lower() for w in words]))) if words else {}
ready=[]; rep=[]
for i in ids:
    tags=set()
    for h in re.findall(r'\b[0-9A-F]{2,}(?:-[0-9A-F]+)*\b',G[i][0][1]): tags|=OM.get(h,set())
    if re.search(r'\bwater\b',G[i][0][1]): tags|={'water','river','sea'}
    W=[x for part in WI[i].split() for x in seg(part)]; best=(0,'',False); L=cand[i]
    for a,w in enumerate(L):
        sc=sound(W,seg(EI[w])); sn=seen(w,tags); best=max(best,(sc+(.001 if sn else 0),w,sn),key=lambda x:(x[2] and x[0]>=.45,x[0]))
        if a+1<len(L):                                     # two words together: CAR + EGG
            q=L[a+1]; s2=sound(W,seg(EI[w])+[(k,False) for k,_ in seg(EI[q])]); n2=sn and seen(q,tags); best=max(best,(s2,w+'+'+q,n2),key=lambda x:(x[2] and x[0]>=.45,x[0]))
    for w in same[i]:                                      # the Welsh IS nearly the English (bws, coffi): the thing itself is the sound-alike
        sc=sound(W,seg(EI[w])); sn=seen(w,tags)
        if sc>=.65 and sn: best=max(best,(sc,w,sn),key=lambda x:(x[2] and x[0]>=.45,x[0]))
    ok=best[2] and best[0]>=.45
    if verd.get(i)=='looked': ok=best[0]>=.45
    if verd.get(i) in('link','pass'): ok=True      # pass = meaning and sound both came through in the blind test (README, step 7)
    if verd.get(i)=='rough': ok=False
    if i in lock: ok=True
    rep.append((i,V[i]['cy'],WI[i].strip(),round(best[0],2),best[1],best[2],ok,verd.get(i,''),G[i][0][0]))
    if ok: ready.append(i)
if want:
    for r in rep: print(*r,sep=' | ')
else:
    
    R=set(ready)
    for i in G: G[i]=[[g[0],g[1]]+([1] if i in R else []) for g in G[i]]
    json.dump(G,open(top+'gifs/gifs.json','w'),ensure_ascii=False,separators=(',',':')); json.dump(rep,open('/tmp/gif_check.json','w'),ensure_ascii=False)
    print(f"{len(ids)} GIFs: {len(ready)} ready, {len(ids)-len(ready)} rough. Sound too far: {sum(r[3]<.45 for r in rep)}; sound-alike not drawn: {sum(not r[5] for r in rep)}")

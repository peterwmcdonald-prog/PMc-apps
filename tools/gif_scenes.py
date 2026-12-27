import re,random,sys,glob
PEOPLE=set('👶🧒👦👧🧑👱👨🧔👩🧓👴👵👮💂🥷👷🤴👸👳👲🧕🤵👰🎅🤶🦸🦹🧙🧚🧛🧜🧝🧞🧟🕵👼🤱🫅💆💇🧖')|{'👩‍🍳','👨‍🍳','🧑‍🍳','🧑‍🏫','👩‍🏫','🧑‍⚕️','🧑‍🌾','🧑‍🎓','🧑‍🎤','🧑‍🚒','🧑‍🚀','🧑‍🔧','🧑‍🎨','🧑‍⚖️','🧑‍💻','🧑‍💼','🧑‍✈️','👨‍🦲','🧑‍🔬','🧑‍🏭'}
LEFT=set('🚗🚙🚌🚎🚐🚑🚒🚓🚕🚚🚛🚜🏎🚲🛵🏍🛺🛻🚂🚃🚋🐘🐢🐎🐕🐖🐄🐂🐃🐏🐑🐐🐪🐫🦙🦒🦌🐁🐀🐇🦔🐈🐅🐆🦓🦏🦛🦘🐿🦫🐓🦃🦆🦢🦚🦜🦤🪿🐊🦎🦕🦖🐋🐳🐟🐠🐡🦈🐬🦐🐛🐜🐝🚁🚢🛶⛵🚤🏃🚶🐉🦬🫎🫏🦣🐒🦍🦧🐩🦮🦗')
LEFT-=set('🐕🦙🦒🦕🦖🐠') 
PAL=[('#DFF3FF','#9AA3AF'),('#FFF0D2','#C9A06A'),('#E4F1E1','#8CC06B'),('#F3E6F7','#B48CC2'),('#FFE6E6','#D99AA0'),('#E5F6F4','#7FB5AE'),('#FFF6CC','#D9B86A'),('#E8ECFB','#8892B8'),('#FDEBDD','#B98B5E'),('#E9F7DC','#7FB861')]
ANIMALS=LEFT-set('🚗🚙🚌🚎🚐🚑🚒🚓🚕🚚🚛🚜🏎🚲🛵🏍🛺🛻🚂🚃🚋🚁🚢🛶⛵🚤🏃🚶')|set('🐕🦙🦒🦕🦖🐠🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🐤🐥🐣🐺🐗🐴🐙🦑🦀🐡🦋🐞🐌🧍🦉🦇🐲🐳')
def bits(e):
    e=e.rstrip('*'); return '⭐' if e in PEOPLE or e.replace('\ufe0f','') in PEOPLE|ANIMALS or e in('🐻‍❄️','🐈‍⬛','🐦‍⬛') else e
class S:
    def __init__(s,wid): s.r=random.Random(wid); s.bg,s.fl=PAL[int(wid)%10]; s.L=6; s.o=[]; s.floor=True; s.rgt=[]
    def e(s,em,x,y,z,mv='',f=None,d=None,fs=None):
        star=em.endswith('*'); em=em.rstrip('*'); b=em.replace('\ufe0f','')
        x0=f'{em} {x} {y} {z} {mv}'.strip()
        ppl=em in PEOPLE or b in PEOPLE
        if f and (ppl or star):
            for q in f.split():
                x0+=' face:'+q
            x0+=f' fs:{fs or (.8 if ppl else .62)}'
        if d=='R' and b in LEFT: x0+=' flip'
        if d=='L' and b in s_right: x0+=' flip'
        s.o.append(x0)
    def a(s,*t): s.o+=t
    def out(s):
        h=f'len {s.L} ; bg {s.bg}'+(f' ; floor {s.fl}' if s.floor else '')
        return h+' ; '+' ; '.join(s.o)
s_right=set('🐕🦙🦒🦕🦖🐠')
def mirror(sp):
    R=[]
    for it in sp.split(' ; '):
        t=it.split(); k=t[0]
        if k in('len','bg','floor','flash','water'): R.append(it); continue
        if k=='line': t[1]=str(100-float(t[1])); t[3]=str(100-float(t[3]))
        else: t[1]=str(100-float(t[1]))
        o=[]; fl=False
        for m in t:
            q=re.match(r'^(to|arc):(-?[\d.]+),(-?[\d.]+)(.*)$',m)
            if q: m=f'{q[1]}:{(-float(q[2]) if k=="line" else 100-float(q[2])):g},{q[3]}{q[4]}'
            m=re.sub(r'^inl(?=@|$)','INR',m); m=re.sub(r'^inr(?=@|$)','inl',m); m=m.replace('INR','inr')
            m=re.sub(r'^outl(?=@|$)','OUTR',m); m=re.sub(r'^outr(?=@|$)','outl',m); m=m.replace('OUTR','outr')
            q=re.match(r'^(tilt|spin):(-?[\d.]+)(.*)$',m)
            if q: m=f'{q[1]}:{-float(q[2]):g}{q[3]}'
            if m=='flip': fl=True; continue
            o.append(m)
        if k not in('box','ball','line','lines') and k not in NOFLIP and not fl: o.append('flip')
        R.append(' '.join(o))
    return ' ; '.join(R)
NOFLIP={'🕐'}
T={}
def tpl(f): T[f.__name__]=f; return f
@tpl
def pile(s,b,*it):
    n=len(it); st=56/max(n,1); t0=6; gap=46/n; ys=[]; y=58; zs=[26,23,20,17,14,12][:n]; big=(n<=3); 
    if big: zs=[30,26,22][:n]
    tops=[]; yy=55
    for z in zs: tops.append(yy-z*.42); yy-=z*.8
    s.e(b,50,72,38,''.join(f'squash@{t0+gap*i+gap*.45:.0f}-{t0+gap*i+gap*.45+4:.0f} ' for i in range(n))+'shake@54-68','happy shock@30 scared@50 dizzy@72')
    xs=[14,86,30,70,8,92]
    for i,e in enumerate(it):
        a=t0+gap*i; s.e(e,50,-30,zs[i],f'to:{50+(-1)**i*1.5},{tops[i]:.0f}@{a:.0f}-{a+gap*.45:.0f} shake@54-68 arc:{xs[i]},{88-zs[i]*.4:.0f}@70-{80+i} spin:{(-1)**i*(1+i%2)}@70-{80+i}')
    s.a('lines 50 46 100 show@68-73'); s.e('⭐',50,46,11,'orbit:18 show@80-100')
@tpl
def crash(s,A,M,R):
    s.e(M,26,66,42,'hop@4-30 shake@34-60 gone@62-63','happy scared@32')
    s.e(A,130,64,46,'to:78,64@6-18 hop@18-26 to:90,64@28-36 shake@36-52 to:44,64@54-62 to:80,68@63-74 tilt:-24@63-70','happy angry@30 dizzy@64',d='L')
    s.e('💨',98,72,26,'show@38-54'); s.e(bits(M),28,64,14,'burst:7@62-84')
    s.e('💥',34,62,84,'show@61-68'); s.e(R,28,62,46,'pop@67-72 hop@78-100','shock smug@80')
@tpl
def grow(s,A,R,I=None):
    s.e(A,50,64,26,'squash@8-12 grow:1.35@12-16 squash@24-28 grow:1.35@28-32 squash@40-44 grow:1.35@44-48 to:50,54@28-48 shake@52-66 gone@67-68','happy smug@28 shock@46 scared@56')
    if I:
        for k,t in enumerate((3,19,35)): s.e(I,110,30,18,f'arc:50,60@{t}-{t+8} gone@{t+7}-{t+9}')
    s.e(bits(I or A),50,56,13,'burst:12@67-94'); s.e('💥',50,56,104,'show@66-73'); s.e(R,50,64,40,'pop@73-78 hop@82-100','shock dizzy@86')
@tpl
def swallow(s,A,*q):
    *it,R=q; n=len(it); g=50/n
    mv=''; 
    for i in range(n): a=6+g*i+g*.62; mv+=f'squash@{a:.0f}-{a+4:.0f} grow:1.17@{a:.0f}-{a+4:.0f} '
    s.e(A,34,58,42,mv+'shake@58-70 squash@70-76 hop@84-100','yum smug@30 shock@58 happy@84')
    for i,e in enumerate(it):
        a=6+g*i; z=20+i*7; s.e(e,122,40,z,f'to:84,58@{a-4:.0f}-{a+g*.2:.0f} arc:36,58@{a+g*.3:.0f}-{a+g*.65:.0f} gone@{a+g*.58:.0f}-{a+g*.68:.0f}')
    s.e('💨',66,54,46,'show@70-80'); s.a('lines 40 56 110 show@69-75')
    s.e(R,40,58,10,'show@71-100 arc:80,66@71-82 grow:3.4@71-82 hop@84-100','dizzy happy@88')
@tpl
def rain(s,A,I,E=None):
    s.e(A,50,64,42,'hop@2-10 squash@14-18 squash@30-34 shake@44-70','happy shock@14 angry@20 shock@30 scared@44')
    s.e(I,50,-20,16,'to:50,42@8-14 arc:80,84@15-24'); s.e(I,50,-30,28,'to:50,38@24-30 arc:16,80@31-42')
    s.e(I,50,40,15,'show@44-76 rain:22')
    k=0
    for y,t in ((84,50),(72,58),(60,66)):
        for x in (12,30,48,66,84): k+=1; s.e(I,x+(k%2)*6-2,y,24,f'pop@{t+(k*3)%7}-{t+(k*3)%7+3}')
    s.e(E or '👀',50,48,20 if not E else 32,'pop@80-85 hop@88-100','happy')
@tpl
def chase(s,A,B):
    s.e(A,-30,68,32,'to:130,68@2-24 hop:3@2-24 gone@25-26','happy',d='R'); s.e(B,-70,72,20,'to:95,72@2-24 to:140,72@24-26 hop:3@2-24 gone@27-28','happy',d='R')
    s.e(A,130,68,32,'to:130,68@0-28 to:-30,68@28-48 hop:3@28-48 gone@49-50','scared',d='L'); s.e(B,180,60,50,'to:180,60@0-28 to:-20,60@30-52 hop:2@30-52 gone@53-54','angry',d='L')
    s.e(A,-30,66,34,'to:-30,66@0-54 to:36,66@54-66 shake@66-72 to:20,78@72-80 tilt:-70@72-80','scared dizzy@72',d='R'); s.e(B,150,50,72,'to:150,50@0-54 to:70,54@56-68 squash@68-74 hop@84-100','angry love@82',d='L')
    s.a('lines 48 60 90 show@67-73'); s.e('💨',16,76,26,'show@4-20'); s.e('💨',84,76,26,'show@30-46'); s.e('❤',50,20,20,'pop@84-89')
@tpl
def reveal(s,C,R,A='🧒'):
    s.e(R,64,62,44,'show@68-100 grow:1.6@68-76 hop@84-100','smug happy@86')
    s.e(C,64,62,54,'shake@10-18 hop@24-32 shake@40-64 to:64,54@28-32 to:64,62@32-36 to:64,-50@66-74 spin:1@66-74')
    s.e(A,-20,66,36,'to:14,66@2-10 to:24,66@18-24 to:12,66@28-32 to:30,66@44-54 to:12,74@68-74 tilt:-30@68-74 shake@76-90','happy shock@28 happy@42 shock@67')
    s.e('❓',18,30,18,'show@12-28'); s.a('lines 64 60 100 show@67-73')
@tpl
def hammer(s,H,A,R=None):
    s.e(A,40,62,48,'squash@13-17 squash@31-35 squash@49-53 shake@53-66 '+('gone@70-71' if R else 'squash@70-128'),'happy shock@13 sad@20 shock@31 scared@40 shock@49 dizzy@70')
    s.e(H,92,30,30,'to:62,42@9-13 to:92,30@15-23 to:62,42@27-31 to:92,30@33-41 to:62,42@45-49 to:92,20@52-62 grow:2@54-64 to:62,36@66-70 to:120,0@76-88')
    for t in (13,31,49): s.e('💥',54,46,30,f'show@{t}-{t+4}')
    s.e('💥',44,58,100,'show@69-75')
    if R: s.e(bits(A),40,60,13,'burst:9@70-90'); s.e(R,42,62,46,'pop@75-80 hop@84-100','dizzy happy@88')
@tpl
def rush(s,A,B,C):
    s.a('box 84 48 34 80 #7A4A22','box 84 48 26 72 #FFD98A shake@58-70')
    s.e(A,54,62,36,'hop@4-10 shake@40-64','happy shock@32 scared@50')
    for i in range(5): s.e(B,-20,[74,70,78,68,76][i],24,f'to:{[24,84,84,84,84][i]},{[74,70,70,66,70][i]}@{8+i*8}-{18+i*8} '+('to:84,68@20-28 gone@27-30' if i==0 else f'gone@{17+i*8}-{20+i*8}'),'happy',d='R')
    s.e(C,-50,58,58,'to:78,56@48-62 squash@62-68 hop@86-100','smug',d='R'); s.e(B,84,50,20,'burst:12@69-96'); s.a('lines 84 50 96 show@67-73')
@tpl
def launch(s,A,B):
    s.e('🔥',50,88,26,'pop@26-30 hop@30-50'); s.e(B,50,72,38,'shake@24-46 to:50,-60@46-56 to:50,74@92-93','happy')
    s.e(A,50,46,34,'hop@4-16 shake@24-46 to:50,-90@46-55 to:50,-60@70-71 to:50,76@72-78 squash@78-84 tilt:180@60-62','happy shock@24 scared@36 dizzy@78')
    s.e('💨',50,80,60,'show@44-58'); s.e('☁',26,24,30,'to:26,120@46-62 op:.9'); s.e('⭐',72,-20,16,'to:72,120@52-66'); s.e('🌙',30,-30,24,'to:30,120@54-70')
    s.a('box 50 50 120 120 #15182F show@56-71'); s.e('🪐',22,26,22,'show@56-71'); s.e('⭐',80,70,10,'show@56-71'); s.e(A,30,70,36,'show@56-71 to:72,34@56-71 spin:1@56-71','shock'); s.e('💥',50,78,80,'show@77-83'); s.e('⭐',50,50,11,'orbit:18 show@84-100')
@tpl
def seesaw(s,A,B):
    s.a('ball 50 84 6 #8A95A3','box 50 76 80 4 #C98A4B tilt:14@0-1 tilt:-28@42-46 shake@46-52')
    s.e(A,22,54,30,'hop@4-28 shake@34-42 to:22,-50@43-54 to:22,-51@54-66 arc:74,26@66-80 squash@80-85','happy smug@14 scared@32 shock@43 dizzy@80')
    s.e(B,78,-60,48,'to:78,56@32-43 squash@43-49 squash@80-86 hop@90-100','smug happy@50',d='L'); s.a('lines 78 60 90 show@43-49')
    s.e('☁',70,18,24,'float'); s.e('💥',76,34,44,'show@79-84')
@tpl
def slip(s,A,B,C):
    for i,(x,y) in enumerate(((86,78),(86,60),(86,42))): s.e(C,x,y,22,f'arc:{[60,96,50][i]},10@70-82 spin:{[2,-2,1][i]}@70-82 outu@80-{90+i*3}')
    s.e(B,34,82,17,'to:14,82@22-28 spin:1@22-28')
    s.e(A,-30,64,42,'to:32,64@4-22 hop@4-20 tilt:-26@22-28 to:52,64@24-36 tilt:50@34-42 to:38,62@40-48 tilt:-24@46-52 to:78,64@52-70 spin:1@54-70 squash@70-76','happy shock@22 scared@40 dizzy@72',d='R')
    s.a('line 4 86 28 86 #334 1.6 show@24-38','line 4 78 22 78 #334 1.6 show@24-38'); s.e('💥',80,60,76,'show@69-76')
@tpl
def multiply(s,A,W='🧑'):
    s.floor=False
    s.e(W,50,82,30,'shake@44-66','happy shock@24 scared@44 dizzy@74')
    P=[(50,42,34,4),(24,46,26,16),(76,46,26,18),(12,22,20,28),(36,18,20,30),(64,18,20,32),(88,22,20,34),(10,70,20,42),(90,70,20,43),(28,76,18,45),(72,76,18,46),(50,14,18,48),(8,92,17,50),(92,92,17,51)]
    for x,y,z,t in P: s.e(A,x,y,z,f'pop@{t}-{t+4} hop@{t+5}-{min(t+14,64)} '+('shake@56-66' if t>10 else 'grow:2.2@66-74 hop@82-100'),'happy')
    s.a('lines 50 46 110 show@65-71')
@tpl
def morph(s,A,R1,R2,W='🧒'):
    s.e(A,58,58,46,'hop@4-14 shake@18-26 gone@27-28','happy scared@16'); s.e(R1,58,58,48,'show@27-52 hop@32-40 shake@44-52','happy shock@44'); s.e(R2,58,56,54,'show@52-100 grow:1.25@54-60 hop@66-100','happy smug@70')
    s.e('💨',58,58,60,'show@24-31'); s.e('✨',58,56,60,'show@49-57'); s.a('lines 58 56 104 show@52-58'); s.e(W,14,70,30,'hop@31-37 shake@54-66 to:4,76@54-60','happy shock@28 love@34 shock@52')
@tpl
def ride(s,A,B,C):
    for a,b in ((0,18),(20,34),(36,46)): s.e('🌳',122,62,34,f'show@{a}-{b} to:-26,62@{a}-{b}')
    s.e(A,50,42,30,'hop:1@2-24 hop:2@24-46 hop:3@46-58 to:40,4@60-70 to:46,40@78-86 to:46,22@86-90 to:46,40@90-94','happy love@20 shock@36 scared@58 dizzy@84')
    s.e(B,50,66,50,'hop:1@2-24 hop:2@24-46 hop:3@46-58 tilt:20@58-64 to:44,30@60-70 to:50,68@78-86 tilt:-20@80-86 squash@86-92','happy',d='L')
    s.e('🪨',122,84,22,'to:34,84@50-59 to:-30,84@59-68'); s.e(C,124,76,28,'to:50,76@66-80 squash@84-98 gone@86-88','happy scared@76'); s.e(bits(C),50,76,14,'burst:8@86-99'); s.e('💨',92,74,28,'show@20-58'); s.e('💥',50,76,76,'show@85-91')
@tpl
def drop(s,A,B):
    s.e(A,44,66,40,'hop@2-14 to:20,66@18-22 to:44,66@26-30 shake@40-56 squash@55-128','happy smug@8 shock@36 scared@46 dizzy@57')
    s.e(B,44,-70,76,'to:44,48@50-57 squash@57-64 to:44,-70@74-82','smug'); s.e(B,84,110,34,'pop@86-90 to:84,72@84-90 hop@92-100','happy'); s.e('❗',72,26,22,'show@36-52'); s.e('💥',44,78,96,'show@56-63'); s.e('⭐',44,60,12,'orbit:20 show@80-100')
@tpl
def tug(s,A,B,M):
    s.a('line 20 64 80 64 #7A4A22 2 shake@20-60 gone@62-63'); 
    s.e(A,16,64,36,'to:8,64@10-18 to:26,64@26-34 to:10,64@42-48 shake@48-62 to:-40,40@63-74 spin:-2@63-74 to:18,76@86-92','happy angry@14 scared@28 angry@44 dizzy@64')
    s.e(B,84,64,36,'to:76,64@10-18 to:94,64@26-34 to:88,64@42-48 shake@48-62 to:140,40@63-74 spin:2@63-74 to:82,76@86-92','happy scared@14 angry@28 angry@44 dizzy@64',d='L')
    s.e(M,50,60,30,'to:42,60@10-18 to:58,60@26-34 to:48,60@42-48 shake@48-62 squash@50-60 grow:1.5@62-68 to:50,20@62-70 to:50,68@76-82 squash@82-86 hop@90-100','happy shock@20 smug@84'); s.a('lines 50 60 90 show@62-68')
@tpl
def shout(s,A,B):
    s.e(B,72,56,52,'hop@4-16 shake@20-26 shake@34-42 shake@50-60 to:150,10@60-74 spin:2@60-74','smug shock@34 scared@50',d='L'); s.e(A,20,76,22,'squash@16-20 squash@30-34 grow:1.35@32-36 squash@44-48 grow:1.5@46-52 shake@50-66 grow:.7@74-80 hop@84-100','happy angry@16 smug@74',d='R')
    s.a('lines 32 70 40 show@20-25','lines 34 66 66 show@34-41','lines 38 60 116 show@50-64'); s.e('💨',62,50,60,'show@58-68'); s.e(B,130,70,34,'to:130,70@0-80 to:88,70@82-90','scared',d='L'); s.e('🏳',130,54,20,'to:130,54@0-80 to:70,52@82-90 wob@90-100')
@tpl
def pot(s,*q):
    *it,R=q; s.a('box 50 90 64 6 #444'); 
    for x in(36,50,64): s.e('🔥',x,92,12,'hop')
    n=len(it)
    for i,e in enumerate(it): a=4+i*10; s.e(e,[14,86,50][i],20,22,f'pop@{a}-{a+3} arc:50,66@{a+4}-{a+11} gone@{a+10}-{a+12}')
    s.a('box 50 72 50 32 #5B7FB5 squash@14-17 squash@24-27 shake@36-42 shake@48-54 shake@58-66','box 22 66 8 5 #333','box 78 66 8 5 #333','box 50 -20 54 6 #8FB0DD to:50,54@34-38 hop:2@40-46 hop:2@48-54 hop:3@56-66 to:50,-50@67-72 tilt:200@67-72')
    s.e('💨',50,40,24,'show@40-46'); s.e('💨',50,36,36,'show@49-56'); s.a('lines 50 50 110 show@67-74'); s.e(bits(it[0]),50,54,12,'burst:8@67-88'); s.e(R,50,60,30,'show@67-100 to:50,34@67-74 grow:1.6@67-75 hop@82-100','happy smug@84'); 
@tpl
def gift(s,A,R):
    s.e(R,64,70,20,'show@60-100 to:64,34@60-68 grow:2.6@60-68 wob:16@68-86 hop@88-100','smug happy@84'); s.a('line 64 76 64 52 #8A95A3 4 show@61-100')
    s.e('🎁',64,72,42,'drop@2-10 shake@18-24 hop@28-36 shake@40-60 gone@61-63'); s.e(A,20,66,38,'hop@10-18 to:34,66@22-28 hop@28-36 to:40,66@44-50 arc:12,78@61-70 tilt:-80@61-70','happy love@10 yum@38 shock@61 dizzy@68')
    s.a('lines 64 66 110 show@60-67'); s.e('🎀',64,66,14,'burst:9@61-86')
@tpl
def fish(s,A,s1,B):
    s.a('box 18 72 40 6 #A9713F tilt:-6@66-72','box 10 88 6 30 #7A4A22'); s.floor=False; s.o.insert(0,'water #4FB3E8 fy:70')
    s.a('line 34 44 62 26 #5B3A29 2 gone@74-75','line 62 26 62 78 #333 1 gone@66-67'); s.e(s1,62,110,18,'to:62,40@12-20 shake@20-28 arc:88,120@30-40','sad')
    s.e(B,64,150,72,'to:64,52@54-66 shake@66-74 to:60,60@74-80 hop@86-100','smug yum@78'); s.e(A,22,50,32,'hop@4-12 hop@20-26 shake@44-54 shake@60-68 arc:70,130@70-80','happy sad@30 shock@46 scared@58'); s.e('💦',64,72,44,'show@54-62'); s.e('💦',70,74,44,'show@79-87'); s.e(A,66,120,24,'to:66,120@0-88 to:66,22@88-94','dizzy')
@tpl
def balloon(s,A,C):
    s.e(A,34,72,34,'shake@20-24 to:36,60@24-32 to:40,34@38-50 float@50-58 to:44,-10@56-57 to:44,34@57-58 shake@60-66 to:60,64@68-76 squash@76-82','happy love@20 scared@44 shock@60 dizzy@77')
    for i,(x,t) in enumerate(((26,4),(34,12),(43,20))): s.e('🎈',x,110,24,f'to:{x},42@{t}-{t+8} to:{x+2},30@24-32 to:{x+6},6@38-50 float@50-58 gone@{60+i*2}-{61+i*2}')
    s.e('🐦',120,8,18,'to:58,8@48-60 to:20,6@60-68 to:-30,-10@68-78'); 
    for i,x in enumerate((32,40,49)): s.e('💥',x,8,20,f'show@{60+i*2}-{62+i*2}')
    s.e(C,64,76,36,'hop@4-40 shake@66-74 squash@75-82 arc:88,74@80-90','happy shock@64 dizzy@78'); s.e('💥',62,70,76,'show@75-81')
@tpl
def domino(s,M,A):
    for i in range(5): t=26+i*6; s.e(M,12+i*14,68,30,f'pop@{2+i*3}-{5+i*3} tilt:62@{t}-{t+7} to:{16+i*14},76@{t}-{t+7}','happy shock@%d dizzy@%d'%(t,t+7))
    s.e(A,88,62,36,'hop@4-24 shake@34-54 to:150,20@57-68 spin:3@57-68 to:88,-60@70-71 to:46,46@78-86 squash@86-92','smug shock@32 scared@44 dizzy@84'); s.e('👆',4,60,22,'inl@18-24 to:12,60@24-27 to:-30,60@30-38'); s.a('lines 84 60 80 show@56-62'); s.e('💥',46,62,60,'show@85-91')
@tpl
def bounce(s,A,B):
    s.e(B,50,78,48,'squash@13-19 squash@29-35 squash@47-53 squash@76-82 shake@82-88 squash@88-128','happy shock@30 dizzy@77'); s.e(A,50,14,32,'to:50,58@6-14 to:50,10@17-24 to:50,58@25-31 to:50,-20@34-41 to:50,58@43-49 to:50,-90@52-60 to:50,-91@60-68 to:50,60@72-77 to:50,72@86-90 spin:1@17-30 spin:2@34-48 spin:3@52-76','happy love@16 shock@36 scared@50 dizzy@78')
    s.a('lines 50 66 60 show@13-18','lines 50 66 80 show@29-34','lines 50 66 100 show@47-52'); s.e('💥',50,68,90,'show@76-82'); s.e('☁',20,16,24,'float'); s.e('🐦',120,10,16,'to:-20,14@50-76')
@tpl
def spin(s,A,*it):
    s.e(A,50,56,40,'spin:1@6-24 spin:3@24-44 spin:6@44-66 grow:1.3@24-60 to:50,58@66-70 wob@70-100','happy smug@24 dizzy@66')
    pos=[(12,74),(88,74),(14,24),(86,24)]
    for i,e in enumerate(it): x,y=pos[i]; a=20+i*8; s.e(e,x,y,24,f'shake@{a-10}-{a} to:{50+(8 if i%2 else -8)},{50+(6 if i>1 else -6)}@{a}-{a+8} orbit:26@{a+8}-66 to:{x},{y}@66-76 spin:{2 if i%2 else -2}@66-76','happy scared@%d dizzy@74'%a)
    s.a('lines 50 56 110 show@64-71'); s.e('🌀',50,56,96,'op:.35 show@40-66 spin:4@40-66'); s.e('⭐',50,30,12,'orbit:18 show@76-100')
@tpl
def stick(s,A,*it):
    s.e(A,50,60,44,'shake@52-66 squash@66-71 hop@84-100','happy shock@12 angry@28 scared@46 shock@66 smug@84'); P=[(28,46),(72,46),(50,34),(30,72),(70,72),(50,80)]; F=[(-30,20),(130,20),(50,-40),(-30,90),(130,90),(50,140)]
    n=6; 
    for i in range(n): e=it[i%len(it)]; a=6+i*7; (x,y),(u,v)=P[i],F[i]; s.e(e,u,v,24,f'to:{x},{y}@{a}-{a+6} shake@52-66 to:{u},{v}@68-78 spin:2@68-78')
    s.a('lines 50 60 116 show@67-74'); s.e(it[0],50,-30,20,'to:50,34@88-94')
@tpl
def wake(s,A,n1,n2,R):
    s.bg,s.fl='#2A3566','#4A3A6A'; s.a('box 34 82 60 12 #7A4A22','box 42 74 44 10 #7FA7E0'); s.e(A,16,64,30,'shake@12-18 shake@32-38 to:16,20@66-70 to:16,64@70-76 shake@78-90','sleep shock@66'); s.e('💤',28,44,16,'float show@0-64')
    s.e(n1,110,50,28,'to:76,50@4-10 shake@10-20 outu@22-30'); s.e(n2,110,50,38,'to:74,50@26-32 shake@32-42 outr@44-52'); s.e(R,150,50,60,'to:76,50@54-64 shake@64-74 hop@80-100','happy',d='L'); s.a('lines 76 50 60 show@11-18','lines 74 50 80 show@33-40','lines 60 50 120 show@64-72')
@tpl
def zoom(s,A,B):
    s.e(A,18,62,40,'to:24,62@8-14 to:30,62@26-32 shake@50-56 to:6,74@60-68 tilt:-40@60-68','happy smug@14 happy@30 shock@50 dizzy@66'); s.e('🔍',40,54,34,'to:48,58@8-14 to:58,60@26-32 grow:1.4@38-44 shake@50-58 arc:20,130@60-72 spin:1@60-72'); s.e(B,76,76,9,'hop@4-44 grow:2@44-48 grow:4.2@56-64 to:70,54@56-64 hop@74-100','happy smug@60'); s.a('lines 70 56 110 show@60-66'); s.e('❓',18,28,16,'show@16-30')
@tpl
def march(s,A,L):
    for i in range(4): s.e(A,-20-i*26,70,26,f'to:{150-i*26},70@2-46 hop:2@2-46','happy',d='R')
    s.e('🥁',84,24,22,'hop@2-46 shake@46-52'); s.e(L,-60,56,58,'to:-60,56@0-46 to:46,56@50-66 hop:2@50-66 squash@66-72 hop@80-100','smug happy@74',d='R')
    for i in range(3): s.e(A,120,[80,76,80][i],22,f'to:{[14,74,90][i]},{[80,78,82][i]}@72-{80+i*3} hop@84-100','love',d='L')
    s.a('lines 46 60 100 show@66-72')
@tpl
def raw(s,*a): pass
def build(lines):
    out={}; errs=[]
    for n,l in enumerate(lines):
        l=l.strip()
        if not l or l[0]=='#': continue
        try:
            head,cap=l.split('|',1); p=head.split(); i,t=p[0],p[1]; st=S(i)
            T[t](st,*p[2:]); sp=st.out()
            if int(i)%2 and t not in('fish','spin','multiply','stick','pile','grow','bounce','launch','rain','wake','pot','domino'): sp=mirror(sp)
            if 'V'+i in out: errs.append('dup '+i)
            out['V'+i]=(cap.strip(),sp)
        except Exception as e: errs.append(f'{l[:50]} :: {type(e).__name__} {e}')
    return out,errs

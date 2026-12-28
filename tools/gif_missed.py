"""Rough GIFs in the order Peter misses the words. python3 tools/gif_missed.py <pmc-data/cymraeg/backup.json>"""
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
import json,re,collections,sys
d=json.load(open('gramadeg/vocab.json'))
W=json.load(open(sys.argv[1]))['words']; G=json.load(open('gramadeg/gifs/gifs.json')); C={c['id']:c for c in d['cards']}
m=collections.Counter(e[1][:5] for e in W['log'] if e[2]==1)
r=[i for i,_ in m.most_common() if i in G and len(G[i][0])<3]
print(len(r),'missed at least once and rough;',sum(m[i]>=3 for i in r),'missed 3+')
for i in r[:42]: print(i,m[i],C[i]['cy'],'=',C[i]['en'],'|',C[i].get('hook',''),'|',G[i][0][0][:90])

"""How the Welsh is really said, next to each GIF caption that claims a sound (rebuilt words only).
   pip install espeakng-loader phonemizer-fork ; python3 tools/gif_sound.py        all rebuilt words
   python3 tools/gif_sound.py cy:sâl en:sail                                          compare two words
Northern reading: ɨ and ø-type vowels are plain "ee"/"ih" in the south. Compare the STRESSED vowel first."""
import espeakng_loader,json,os,re,sys
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); 
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except Exception as e: print(e)
from phonemizer.backend import EspeakBackend
cy=EspeakBackend('cy',with_stress=True); en=EspeakBackend('en-gb',with_stress=True)
if len(sys.argv)>1:
    for a in sys.argv[1:]:
        l,w=a.split(':'); print(a,(cy if l=='cy' else en).phonemize([w])[0])
else:
    R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg/'); G=json.load(open(R+'gifs/gifs.json')); V={c['id']:c for c in json.load(open(R+'vocab.json'))['cards']}
    ids=[i for i in G if len(G[i])==1]; I=cy.phonemize([V[i]['cy'].split(' / ')[0] for i in ids])
    for i,x in zip(ids,I): print(i,V[i]['cy'],'|',x.strip(),'|',G[i][0][0].split('. ')[0])

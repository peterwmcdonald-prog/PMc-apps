"""Eleven moments of each GIF, start to finish. python3 tools/gif_strip.py /tmp/out V0088 V0274   then LOOK at /tmp/out/s00.jpg"""
import os,json,http.server,threading,functools,io,sys,re,math
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../gramadeg'); out=sys.argv[1]; os.makedirs(out,exist_ok=True); ids=sys.argv[2:]
if ids[0].endswith('.txt'): ids=re.findall(r'^(V\d{4}) ',open(ids[0]).read(),re.M)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
u='http://127.0.0.1:%d/'%srv.server_port; G=json.load(open(root+'/gifs/gifs.json'))
T=(6,16,26,35,45,55,63,71,79,87,97); S=150; ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':S,'height':S}); g.goto(u+'manifest.json')
    g.set_content('<style>body{margin:0}svg{display:block;width:100%}</style><script>window.GIF_STILL=1</script><script src="'+u+'gif.js"></script><div id=o></div>'); g.wait_for_function('window.GIF')
    for n in range(0,len(ids),6):
        ch=ids[n:n+6]; c=Image.new('RGB',(S*len(T)+30,(S+20)*len(ch)),'white'); d=ImageDraw.Draw(c)
        for r,i in enumerate(ch):
            cap,sp=G[i][0][:2]; g.evaluate('([s,b])=>{window.M=GIF.mount(o,s,b+"gifs/e/")}',[sp,u]); g.wait_for_load_state('networkidle'); g.wait_for_timeout(60)
            d.text((4,r*(S+20)+2),i+'  '+cap,fill='black',font=ft)
            for j,t in enumerate(T):
                g.evaluate('t=>M.at(t)',t); c.paste(Image.open(io.BytesIO(g.screenshot())).convert('RGB'),(j*(S+3),r*(S+20)+18))
        c.save(out+'/s%02d.jpg'%(n//6),quality=82)
    print(math.ceil(len(ids)/6))

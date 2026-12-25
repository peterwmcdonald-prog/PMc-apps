"""Contact sheets for checking GIFs: each row is one GIF at 8 moments.
   python3 tools/gif_sheet.py OUT_FOLDER ID [ID ...]      (needs playwright + chromium)"""
import json, sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gramadeg')
out, ids = sys.argv[1], sys.argv[2:]
os.makedirs(out, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = 'http://127.0.0.1:%d/' % srv.server_port
T = [3, 15, 28, 41, 54, 67, 80, 93]
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1180, 'height': 1000})
    errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(base + 'manifest.json'); g.set_content('<base href="%s"><style>body{margin:0;font:13px sans-serif;background:#888}.r{display:flex;gap:4px;margin:0 0 4px}.r p{width:120px;margin:0;color:#fff}.r div{width:128px;height:128px}svg{display:block}</style><script>window.GIF_STILL=1</script><script src="%sgif.js"></script><div id="o"></div>' % (base, base))
    g.wait_for_function('window.GIF')
    data = json.load(open(os.path.join(root, 'gifs/gifs.json'))); cy = {c['id']: c['cy'] for c in json.load(open(os.path.join(root, 'vocab.json')))['cards']}
    for n in range(0, len(ids), 3):
        part = [[i, cy[i], data[i]] for i in ids[n:n + 3]]
        g.evaluate('''([part, T, base]) => { o.innerHTML = ''; part.forEach(([id, cy, gs]) => gs.forEach(([c, s], k) => { const r = document.createElement('div'); r.className = 'r'; const q = document.createElement('p'); q.textContent = id + ' ' + cy + ' ' + (k + 1) + ': ' + c; r.append(q);
          T.forEach(t => { const d = document.createElement('div'); r.append(d); GIF.mount(d, s, base + 'gifs/e/').at(t); }); o.append(r); })); }''', [part, T, base])
        g.wait_for_load_state('networkidle'); g.wait_for_timeout(250)
        g.locator('#o').screenshot(path='%s/sheet-%02d.png' % (out, n // 3 + 1))
    print(len(range(0, len(ids), 3)), 'sheets', errs)

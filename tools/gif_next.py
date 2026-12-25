"""Next words needing GIFs: python3 tools/gif_next.py [HOW_MANY] [backup.json]. Order: most missed, not started, the rest."""
import json, os, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gramadeg')
n = int(sys.argv[1]) if len(sys.argv) > 1 else 30
cards = [c for c in json.load(open(os.path.join(root, 'vocab.json')))['cards'] if c.get('status') != 'Dropped']
done = json.load(open(os.path.join(root, 'gifs/gifs.json')))
st = {}
if len(sys.argv) > 2: st = {k[:-2]: c for k, c in json.load(open(sys.argv[2]))['words']['c'].items() if k.endswith(':f') and c['st'] > 0}
todo = [c for c in cards if c['id'] not in done]
def rank(c):
    s = st.get(c['id'])
    return (0, -s['lapses']) if s and s['lapses'] else (1, 0) if not s else (2, 0)
todo.sort(key=rank)
print(f'{len(done)} done, {len(todo)} to go')
for c in todo[:n]: print(c['id'], c['cy'], '|', c['en'], f"({c['sense']})" if c.get('sense') else '', '|', c['type'], '|', c.get('hook') or 'no hook')

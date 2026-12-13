#!/usr/bin/env python3
"""Spare translation passages for Cymraeg, written by a weekly Claude task.

  passages.py brief DATA_DIR            print the writing rules, the words Peter knows and how many to write
  passages.py add   DATA_DIR FILE.json  check FILE ({"passages":[...]}) and add them to DATA_DIR/cymraeg/passages.json
"""
import json, re, sys, datetime, pathlib

APP = pathlib.Path(__file__).resolve().parent.parent / 'gramadeg'
TARGET = 10

def load(data):
    b = json.load(open(data / 'cymraeg/backup.json', encoding='utf-8'))
    w = b.get('words') or {}
    vocab = json.load(open(APP / 'vocab.json', encoding='utf-8'))['cards']
    mine = {a['id'] for a in w.get('add', [])}
    words = [dict(c, **(w.get('ed', {}).get(c['id']) or {})) for c in [v for v in vocab if v['id'] not in mine] + w.get('add', [])]
    known = [c for c in words if c.get('status') != 'Dropped' and (w.get('c', {}).get(c['id'] + ':f') or {}).get('st', 0) > 0]
    f = data / 'cymraeg/passages.json'
    old = json.load(open(f, encoding='utf-8'))['passages'] if f.exists() else []
    used = set((b.get('trans') or {}).get('used', []))
    return known, old, [p for p in old if p['id'] not in used]

def brief(data):
    known, old, unused = load(data)
    rules = re.search(r"const T_WRITE = `(.*?)`;", (APP / 'trans.js').read_text(encoding='utf-8'), re.S).group(1)
    print(rules.replace('Always reply by calling the passage tool.', '').strip())
    print(f"\nWRITE: {max(0, TARGET - len(unused))} passages ({len(unused)} still unread).")
    print('Rotate VOICE: southern, northern, a conversation between a southern and a northern speaker.')
    print('Topics already used:', '; '.join(p.get('topic', '') for p in old[-30:]) or 'none')
    print(f'\nKNOWN ({len(known)} words; id headword ~ other forms = English):')
    for c in known:
        alt = ''.join(f" ~ {c[k]}" for k in ('n', 's') if c.get(k))
        print(f"{c['id']} {c['cy']}{alt} = {c['en']}")
    print('\nFile format: {"passages":[{"title","title_en","topic","voice","sentences":[{"cy","en"}],"words":[{"seen","cy","id","en","note"}]}]}')

def add(data, src):
    known, old, unused = load(data)
    ids = {c['id'] for c in known}
    new = json.load(open(src, encoding='utf-8'))['passages']
    stamp = datetime.datetime.now(datetime.timezone.utc)
    bad = []
    for n, p in enumerate(new):
        ok = all(p.get(k) for k in ('title', 'title_en', 'topic', 'voice', 'sentences', 'words'))
        ok = ok and 7 <= len(p['sentences']) <= 11 and all(s.get('cy') and s.get('en') for s in p['sentences'])
        if not ok: bad.append(f'passage {n+1}: missing fields or not 7 to 10 sentences'); continue
        cov = sum(1 for w in p['words'] if w.get('id') in ids) / len(p['words'])
        if not 0.82 <= cov <= 0.95: bad.append(f'passage {n+1}: {cov:.0%} known words, aim for about 90%')
        p.update(id=f"{stamp:%Y%m%d%H%M}-{n}", made=stamp.isoformat(), v=2)
    if bad: sys.exit('\n'.join(bad))
    out = data / 'cymraeg/passages.json'
    out.write_text(json.dumps({'passages': (unused + new)[-30:]}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'Added {len(new)}; {len(unused) + len(new)} waiting.')

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[2])
    brief(d) if sys.argv[1] == 'brief' else add(d, sys.argv[3])

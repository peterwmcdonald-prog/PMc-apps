"""Cymraeg Words: build the check pack for another AI, and apply the corrections it returns.

  python3 tools/vocab_test.py export [backup.json]
      Writes test/words_NN.tsv (full cards) and test/index.tsv (every word on one line).
      With the app's backup, phone edits and added words are included (note: the repo is public).

  python3 tools/vocab_test.py apply corrections.tsv
      Applies the corrections to gramadeg/vocab.json.

  python3 tools/vocab_test.py apply corrections.tsv welsh_vocab_master.tsv mnemonics.tsv
      Also applies them to the master lists, so the next vocab_build.py doesn't undo them.

A correction is applied only if its "current" text still matches the card. Edits made on the
phone always win over vocab.json.
"""
import sys, os, csv, json

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOCAB, OUT, SIZE = os.path.join(ROOT, 'gramadeg', 'vocab.json'), os.path.join(ROOT, 'test'), 130
FIELDS = ['id', 'en', 'sense', 'cy', 'type', 'g', 'pl', 'n', 's', 'exCy', 'exEn', 'notes', 'also', 'hook']
MASTER = {'en': 'English', 'sense': 'Sense', 'cy': 'Welsh', 'type': 'Type', 'g': 'Gender', 'pl': 'Plural',
          'n': 'North', 's': 'South', 'exCy': 'Example_CY', 'exEn': 'Example_EN', 'notes': 'Notes',
          'also': 'Also_means'}


def clean(v):
    return ' '.join(str(v or '').split())


def write_tsv(path, fields, rows):
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write('\t'.join(fields) + '\n')
        for r in rows:
            f.write('\t'.join(clean(r.get(k)) for k in fields) + '\n')


def read_tsv(path):
    with open(path, encoding='utf-8-sig') as f:
        r = csv.DictReader(f, delimiter='\t', quoting=csv.QUOTE_NONE)
        return r.fieldnames, list(r)


def export(backup=None):
    cards = {c['id']: c for c in json.load(open(VOCAB, encoding='utf-8'))['cards']}
    if backup:
        w = json.load(open(backup, encoding='utf-8')).get('words') or {}
        for a in w.get('add') or []: cards[a['id']] = dict(a)
        for i, e in (w.get('ed') or {}).items():
            if i in cards: cards[i].update(e)
    rows = [c for c in cards.values() if c.get('status') != 'Dropped']
    os.makedirs(OUT, exist_ok=True)
    for n in range(0, len(rows), SIZE):
        write_tsv(os.path.join(OUT, f'words_{n // SIZE + 1:02}.tsv'), FIELDS, rows[n:n + SIZE])
    write_tsv(os.path.join(OUT, 'index.tsv'), ['id', 'en', 'sense', 'cy', 'type'], rows)
    print(f'{len(rows)} words in {(len(rows) + SIZE - 1) // SIZE} batches -> {OUT}')


def apply(corrections, master=None, mnem=None):
    head, fixes = read_tsv(corrections)
    if not {'id', 'field', 'current', 'proposed'} <= set(head or []):
        sys.exit('Corrections need tab-separated columns: id field current proposed severity reason')
    data = json.load(open(VOCAB, encoding='utf-8'))
    cards = {c['id']: c for c in data['cards']}
    mrows = hrows = {}
    if master:
        mhead, ml = read_tsv(master); hhead, hl = read_tsv(mnem)
        mrows = {r['ID']: r for r in ml}; hrows = {r['ID']: r for r in hl}
    done, skipped = 0, []
    for x in fixes:
        i, f, old, new = (clean(x.get(k)) for k in ('id', 'field', 'current', 'proposed'))
        c = cards.get(i)
        if not c or f not in FIELDS[1:] or clean(c.get(f)) != old or (not new and f in ('en', 'cy', 'type')):
            skipped.append(f'{i} {f}'); continue
        c[f] = new
        if f == 'hook' and new: c.setdefault('hk', 'sound')
        if not new: del c[f]
        if i in mrows and f in MASTER: mrows[i][MASTER[f]] = new
        if i in hrows and f == 'hook': hrows[i]['Hook'] = new
        if i in hrows and f == 'cy': hrows[i]['Welsh'] = new
        done += 1
    with open(VOCAB, 'w', encoding='utf-8') as out:
        json.dump(data, out, ensure_ascii=False, separators=(',', ':'))
    if master:
        write_tsv(master, mhead, ml); write_tsv(mnem, hhead, hl)
    print(f'{done} applied, {len(skipped)} skipped' + (': ' + ', '.join(skipped) if skipped else ''))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['export'] and len(a) <= 2: export(*a[1:])
    elif a[:1] == ['apply'] and len(a) in (2, 4): apply(*a[1:])
    else: sys.exit(__doc__)

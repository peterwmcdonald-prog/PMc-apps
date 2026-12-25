"""Cymraeg Words: master vocab TSV + memory hooks -> gramadeg/vocab.json

Usage:  python3 tools/vocab_build.py welsh_vocab_master.tsv mnemonics.tsv

vocab.json is the BASE word list the app starts from. The app is the master copy:
edits and new words made on the phone are stored on the phone (and in its backups)
and always win over this file. So re-running this script to add a new set of words
(e.g. V1041-V2000) is safe: new IDs appear in the app, Peter's own edits are kept.

Words added on the phone (A-ids) can sit in the master too, via tools/vocab_sync.py; the app keeps
using its own copy of those.

Rules (same as the Anki builder):
  * IDs are never changed or reused. They are the key for progress.
  * Rows are never deleted. Status = Dropped keeps the row but takes it out of reviews.
"""
import sys, os, csv, json, re, datetime

FIELDS = ['ID','English','Sense','Welsh','Type','Gender','Plural','North','South',
          'Example_CY','Example_EN','Notes','Also_means','Topic','Reverse','Status','Tags']
TYPES = {'noun','verb','adj','adv','prep','conj','pron','num','interj','phrase'}
LABEL = {'noun':'noun','verb':'verb','adj':'adjective','adv':'adverb','prep':'preposition',
         'conj':'conjunction','pron':'pronoun','num':'number','interj':'interjection','phrase':'phrase'}
# English word class where it differs from the Welsh Type (copied from build_anki.py).
EN_POS = {
 'V0155':'verb', 'V0223':'adjective', 'V0232':'adjective', 'V0241':'adjective', 'V0242':'adjective',
 'V0279':'adjective', 'V0286':'adjective', 'V0306':'quantity word', 'V0307':'quantity word',
 'V0315':'noun', 'V0336':'adverb', 'V0337':'adverb', 'V0341':'adverb', 'V0378':'number',
 'V0634':'adverb', 'V0916':'adjective', 'V0946':'adjective', 'V0947':'adjective',
 'V0948':'adjective', 'V0954':'adjective', 'V0989':'noun', 'V0991':'noun',
 'V1005':'conjunction', 'V1008':'preposition', 'V1013':'preposition', 'V1020':'pronoun',
 'V1021':'pronoun', 'V1023':'adverb', 'V1029':'adverb',
}
HOOK_KINDS = {'sound', 'link', 'cue'}


def en_pos(r):
    if r['ID'] in EN_POS: return EN_POS[r['ID']]
    if r['English'].lower().startswith('to '): return 'verb'
    return LABEL[r['Type']]


def read_tsv(path):
    with open(path, encoding='utf-8') as f:
        return [{k: (v or '').strip() for k, v in r.items()}
                for r in csv.DictReader(f, delimiter='\t', quoting=csv.QUOTE_NONE)]


def main(src, hooks_path, out):
    rows = read_tsv(src)
    hooks = {h['ID']: h for h in read_tsv(hooks_path)} if hooks_path and os.path.exists(hooks_path) else {}
    # built-in pictures aren't in the master list, so carry them over from the vocab.json being replaced
    imgs = {c['id']: c['img'] for c in json.load(open(out, encoding='utf-8'))['cards'] if c.get('img')} if os.path.exists(out) else {}
    errs, seen, cards = [], set(), []
    for r in rows:
        i = r['ID']
        if not re.fullmatch(r'[VA]\d{4}', i): errs.append(f'bad ID {i}')   # A-ids: words first added on the phone
        if i in seen: errs.append(f'duplicate ID {i}')
        seen.add(i)
        if r['Type'] not in TYPES: errs.append(f'{i} bad Type {r["Type"]}')
        if not r['English'] or not r['Welsh']: errs.append(f'{i} missing English/Welsh')
        c = {'id': i, 'en': r['English'], 'sense': r['Sense'], 'cy': r['Welsh'], 'type': r['Type'],
             'pos': en_pos(r) if r['Type'] in TYPES else r['Type'],
             'g': r['Gender'], 'pl': r['Plural'], 'n': r['North'], 's': r['South'],
             'exCy': r['Example_CY'], 'exEn': r['Example_EN'], 'notes': r['Notes'],
             'also': r['Also_means'], 'topic': r['Topic'], 'rev': r['Reverse'] == 'Y',
             'status': r['Status'], 'tags': r['Tags']}
        if imgs.get(i): c['img'] = imgs[i]
        h = hooks.get(i)
        if h and h['Hook']:
            if h['Welsh'] != r['Welsh']: errs.append(f'hook {i}: Welsh "{h["Welsh"]}" != master "{r["Welsh"]}"')
            elif h['Kind'] not in HOOK_KINDS: errs.append(f'hook {i}: bad Kind {h["Kind"]}')
            else: c['hk'] = h['Kind']; c['hook'] = h['Hook']
        cards.append({k: v for k, v in c.items() if v not in ('', False)})
    if errs: sys.exit('CHECK FAILED:\n' + '\n'.join(errs))
    data = {'version': datetime.date.today().isoformat() + f' · {len(cards)} words', 'cards': cards}
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(cards)} words, {sum("hook" in c for c in cards)} hooks, '
          f'{sum(c.get("rev", False) for c in cards)} reverse cards -> {out} ({os.path.getsize(out)//1024} KB)')


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None,
         os.path.join(here, '..', 'gramadeg', 'vocab.json'))

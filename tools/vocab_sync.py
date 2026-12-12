"""Cymraeg Words: copy phone edits and added words back into the master list.

Usage:  python3 tools/vocab_sync.py backup.json welsh_vocab_master.tsv mnemonics.tsv

backup.json is the app's GitHub backup (pmc-data repo, cymraeg/backup.json) or an exported
backup file. The phone is the master copy for anything edited or added there; this script
just keeps welsh_vocab_master.tsv and mnemonics.tsv in step, so the master list is current
when new sets of words are drafted (and duplicates can be spotted).

* Edited words (V-ids): the changed fields are written into the master row.
* Words added on the phone or from Snap (A-ids, e.g. A0001): appended to the master with
  their A-id, so progress on the phone still matches. The app always prefers its own copy.
* Hooks edited or added on the phone go into mnemonics.tsv.
* Nothing is deleted. Both files are rewritten in place; run vocab_build.py afterwards.
"""
import sys, csv, json, re

FIELDS = ['ID', 'English', 'Sense', 'Welsh', 'Type', 'Gender', 'Plural', 'North', 'South',
          'Example_CY', 'Example_EN', 'Notes', 'Also_means', 'Topic', 'Reverse', 'Status', 'Tags']
HOOK_FIELDS = ['ID', 'Welsh', 'Kind', 'Hook']
APP_TO_TSV = {'en': 'English', 'sense': 'Sense', 'cy': 'Welsh', 'type': 'Type', 'g': 'Gender',
              'pl': 'Plural', 'n': 'North', 's': 'South', 'exCy': 'Example_CY', 'exEn': 'Example_EN',
              'notes': 'Notes', 'also': 'Also_means', 'topic': 'Topic', 'status': 'Status', 'tags': 'Tags'}


def clean(v):
    return re.sub(r'[\t\r\n]+', ' ', str(v if v is not None else '')).strip()


def read(path, fields):
    with open(path, encoding='utf-8') as f:
        rows = list(csv.DictReader(f, delimiter='\t', quoting=csv.QUOTE_NONE))
    return [{k: (r.get(k) or '') for k in fields} for r in rows]


def write(path, fields, rows):
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write('\t'.join(fields) + '\n')
        for r in rows:
            f.write('\t'.join(clean(r.get(k, '')) for k in fields) + '\n')


def apply(row, ch):
    changed = []
    for k, col in APP_TO_TSV.items():
        if k in ch and clean(ch[k]) != row[col]:
            row[col] = clean(ch[k]); changed.append(col)
    if 'rev' in ch:
        v = 'Y' if ch['rev'] else ''
        if v != row['Reverse']: row['Reverse'] = v; changed.append('Reverse')
    return changed


def apply_hook(hooks, wid, welsh, ch):
    if 'hook' not in ch and 'hk' not in ch: return False
    h = hooks.get(wid)
    if h is None:
        if not clean(ch.get('hook')): return False
        h = hooks[wid] = {'ID': wid, 'Welsh': welsh, 'Kind': '', 'Hook': ''}
    new = {'Welsh': welsh, 'Kind': clean(ch.get('hk', h['Kind'])) or ('sound' if clean(ch.get('hook', h['Hook'])) else ''),
           'Hook': clean(ch.get('hook', h['Hook']))}
    if all(h[k] == v for k, v in new.items()): return False
    h.update(new); return True


def main(backup, master, mnem):
    d = json.load(open(backup, encoding='utf-8'))
    w = d.get('words') or {}
    rows, hooks_list = read(master, FIELDS), read(mnem, HOOK_FIELDS)
    by_id = {r['ID']: r for r in rows}
    hooks = {h['ID']: h for h in hooks_list}
    order = [h['ID'] for h in hooks_list]
    edited, added, hooked = [], [], 0
    for wid, ch in sorted((w.get('ed') or {}).items()):
        r = by_id.get(wid)
        if not r: print(f'skip {wid}: not in the master list'); continue
        cols = apply(r, ch)
        if apply_hook(hooks, wid, r['Welsh'], ch): hooked += 1; cols.append('hook')
        if cols: edited.append(f'{wid} {r["Welsh"]}: {", ".join(cols)}')
    for a in w.get('add') or []:
        wid = a.get('id', '')
        if not re.fullmatch(r'A\d{4}', wid) or not a.get('en') or not a.get('cy'): continue
        new = wid not in by_id
        if new:
            r = {k: '' for k in FIELDS}; r['ID'] = wid; rows.append(r); by_id[wid] = r
        r = by_id[wid]
        cols = apply(r, a)
        if apply_hook(hooks, wid, r['Welsh'], a): hooked += 1; cols.append('hook')
        if new: added.append(f'{wid} {r["Welsh"]} = {r["English"]}')
        elif cols: edited.append(f'{wid} {r["Welsh"]}: {", ".join(cols)}')
    # keep hook Welsh in step with the master
    for wid, h in hooks.items():
        if wid in by_id and h['Welsh'] != by_id[wid]['Welsh']: h['Welsh'] = by_id[wid]['Welsh']
    write(master, FIELDS, rows)
    write(mnem, HOOK_FIELDS, [hooks[i] for i in order] + [h for i, h in hooks.items() if i not in order])
    print(f'{len(edited)} words changed, {len(added)} added, {hooked} hooks updated')
    for x in edited + added: print('  ' + x)


if __name__ == '__main__':
    if len(sys.argv) != 4: sys.exit(__doc__)
    main(*sys.argv[1:])

"""Anki review history -> gramadeg/anki-history.json (one-off move from Anki to Gramadeg Words).

Usage:  python3 tools/anki_import.py "Welsh Vocab.apkg"          (deck exported WITH scheduling information)
        python3 tools/anki_import.py "collection.colpkg"         (or a whole-collection export)
Needs:  pip install anki zstandard --break-system-packages                 (Anki's own engine reads the file)

What it does
  * Opens the export with Anki's own code, so card states, due dates and review log are read exactly.
  * Memory state (stability/difficulty) per card comes from Anki's FSRS:
      - if Anki already had FSRS memory states, they are used as they are;
      - otherwise Anki computes them from the review log.
  * FSRS parameters: Peter's own from Anki if he had optimised them; otherwise Anki's optimiser is run on
    his review log (if there is enough of it) — this is exactly what Anki's "Optimize" button does.
  * Writes gramadeg/anki-history.json. The app applies it once (Anki's state wins for every card Anki had
    started; cards Anki never showed keep whatever the phone has).
"""
import sys, os, json, hashlib, tempfile, datetime, collections, re, zipfile
from zoneinfo import ZoneInfo
from anki.collection import Collection, ImportAnkiPackageRequest, ImportAnkiPackageOptions

TZ, ROLL_H, EPOCH = ZoneInfo('Europe/London'), 4, datetime.date(1970, 1, 1)
OPTIMISE_MIN_REVIEWS = 400


def dnum(ms):
    d = datetime.datetime.fromtimestamp(ms / 1000, TZ) - datetime.timedelta(hours=ROLL_H)
    return (d.date() - EPOCH).days


def day_start_ms(n):
    d = EPOCH + datetime.timedelta(days=n)
    return int(datetime.datetime(d.year, d.month, d.day, ROLL_H, tzinfo=TZ).timestamp() * 1000)


def main(src, out, optimise=True):
    raw = open(src, 'rb').read()
    tmp = tempfile.mkdtemp()
    if src.lower().endswith('.colpkg'):
        # Whole-collection export: unpack the collection file and open it directly.
        z, path = zipfile.ZipFile(src), os.path.join(tmp, 'c.anki2')
        names = z.namelist()
        if 'collection.anki21b' in names:
            import zstandard
            with z.open('collection.anki21b') as f, open(path, 'wb') as o:
                zstandard.ZstdDecompressor().copy_stream(f, o)
        else:
            with open(path, 'wb') as o: o.write(z.read('collection.anki21' if 'collection.anki21' in names else 'collection.anki2'))
        col = Collection(path)
    else:
        col = Collection(os.path.join(tmp, 'c.anki2'))
        col.import_anki_package(ImportAnkiPackageRequest(package_path=os.path.abspath(src),
                                options=ImportAnkiPackageOptions(with_scheduling=True, merge_notetypes=True)))
    col.set_config('fsrs', True)
    now = int(datetime.datetime.now(TZ).timestamp() * 1000)
    today_app, today_anki = dnum(now), col.sched.today

    cards = []
    for cid in col.find_cards(''):
        c = col.get_card(cid)
        fid = c.note().fields[0].strip()
        if re.fullmatch(r'V\d{4}', fid) and c.ord in (0, 1):
            cards.append((fid + (':f' if c.ord == 0 else ':r'), c))
    if not cards: sys.exit('No Welsh vocab cards (IDs V0001…) found in this file.')
    did = collections.Counter(c.odid or c.did for _, c in cards).most_common(1)[0][0]
    conf = col.decks.config_dict_for_deck_id(did)
    steps = [float(x) for x in conf['new']['delays']] or [1.0, 10.0]
    relearn = [float(x) for x in conf['lapse']['delays']] or [10.0]

    revlog = collections.defaultdict(list)
    for (rid, cid, ease, ivl, rtime, rtype) in col.db.all('select id, cid, ease, ivl, time, type from revlog order by id'):
        if ease > 0 and rtype in (0, 1, 2, 3): revlog[cid].append((rid, ease, ivl, rtime, rtype))
    n_reviews = sum(len(v) for v in revlog.values())

    # FSRS parameters
    own = [float(x) for x in (conf.get('fsrsParams6') or [])]
    params, source = None, 'FSRS defaults'
    if len(own) == 21:
        params, source = own, 'your own FSRS parameters from Anki'
    elif optimise and n_reviews >= OPTIMISE_MIN_REVIEWS:
        cids = [c.id for _, c in cards]
        search = 'cid:' + ','.join(str(i) for i in cids)
        r = col._backend.compute_fsrs_params(search=search, current_params=[], ignore_revlogs_before_ms=0,
                                             num_of_relearning_steps=len(relearn), health_check=False)
        if len(r.params) == 21:
            params, source = [round(float(x), 4) for x in r.params], f'optimised by Anki on {r.fsrs_items} reviews'
    if params:
        conf['fsrsParams6'] = params; col.decks.update_config(conf)

    st_map = {1: 1, 2: 2, 3: 3}
    out_cards, log, day = {}, [], collections.defaultdict(lambda: {'n': 0, 'r': 0, 'ok': 0})
    started = mature = due_now = 0
    for key, c in cards:
        rl = revlog.get(c.id, [])
        for i, (rid, ease, ivl, rtime, rtype) in enumerate(rl):
            prev = (0 if i == 0 else 1) if rtype == 0 else 2 if rtype in (1, 3) else 3
            log.append([rid, key, ease, int(rtime), prev, ivl if ivl > 0 else 0])
            dd = day[dnum(rid)]
            if prev == 0: dd['n'] += 1
            elif prev == 2: dd['r'] += 1; dd['ok'] += ease > 1
        if c.type == 0: continue
        if c.memory_state and c.memory_state.stability > 0 and not params:
            s, d = c.memory_state.stability, c.memory_state.difficulty
        else:
            m = col._backend.compute_memory_state(c.id)
            s, d = (m.state.stability, m.state.difficulty) if m.HasField('state') else (max(c.ivl, 1), 5.0)
        st = st_map.get(int(c.type), 2)
        due = c.odue if c.odid else c.due
        if st == 2:
            due_val = today_app + (due - today_anki)
        elif due > 1_000_000_000:
            due_val = due * 1000
        else:
            due_val = day_start_ms(today_app + (due - today_anki))
        stp = steps if st == 1 else relearn
        step = max(0, len(stp) - (c.left % 1000)) if st in (1, 3) else 0
        last = (c.last_review_time * 1000) if c.last_review_time else (rl[-1][0] if rl else None)
        out_cards[key] = {'st': st, 'due': due_val, 's': round(s, 5), 'd': round(d, 5), 'step': step, 'last': last,
                          'reps': c.reps, 'lapses': c.lapses, 'ivl': c.ivl, 'sus': 1 if c.queue == -1 else 0}
        started += key.endswith(':f'); mature += key.endswith(':f') and st == 2 and c.ivl >= 21
        due_now += (st == 2 and due_val <= today_app) or st in (1, 3)

    data = {'stamp': hashlib.sha1(raw).hexdigest()[:12], 'exported': datetime.datetime.fromtimestamp(os.path.getmtime(src), TZ).isoformat(timespec='minutes'),
            'source': os.path.basename(src),
            'cfg': {'newDay': int(conf['new']['perDay']), 'maxRev': int(conf['rev']['perDay']),
                    'ret': round(float(conf.get('desiredRetention') or 0.9), 2), **({'w': params} if params else {}),
                    'steps': steps, 'relearn': relearn},
            'cards': out_cards, 'log': log, 'day': {str(k): v for k, v in day.items()}}
    with open(out, 'w', encoding='utf-8') as f: json.dump(data, f, separators=(',', ':'))
    first = min((e[0] for e in log), default=None)
    print(f'{len(cards)} cards in the file · {started} English→Welsh words started · {mature} known well (21+ days)')
    print(f'{n_reviews} reviews since {datetime.datetime.fromtimestamp(first/1000, TZ).date() if first else "-"} · {due_now} due now')
    print(f'new a day {data["cfg"]["newDay"]} · retention {data["cfg"]["ret"]} · {source}')
    print(f'-> {out} ({os.path.getsize(out)//1024} KB)')
    col.close()


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    main(sys.argv[1], os.path.join(here, '..', 'gramadeg', 'anki-history.json'), optimise='--no-optimise' not in sys.argv)

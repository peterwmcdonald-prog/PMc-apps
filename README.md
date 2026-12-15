# PMc-apps
Claude-made apps. All apps: https://peterwmcdonald-prog.github.io/PMc-apps/ (`index.html` — add each new app there too).

- [Streaks](https://peterwmcdonald-prog.github.io/PMc-apps/streaks-app/) – habit tracker (Welsh, CSHP, OD, weight). Habits count from 12 Dec 2026. Data lives on the phone; GitHub backup (below) saves it to `streaks/backup.json`. "Add Welsh minutes from Cymraeg" reads the minutes Cymraeg copies to the clipboard.
- [Cymraeg](https://peterwmcdonald-prog.github.io/PMc-apps/gramadeg/) (was Gramadeg; folder name kept so links and progress stay) – Peter's Welsh hub: **Today** (words, grammar, translation), **Words** (flashcards that replaced Anki: FSRS scheduling), **Grammar** (course + practice), **Progress** (path to 1,000/1,500/2,000 words, grammar insights, grammar map), **Rules**, **Translation** (daily passage written live via the Snap key) and **Snap** (photo → grammar explained + new words to add).
  - Grammar questions live in `gramadeg/content.json`; edit and run `python3 tools/gramadeg_build.py`; `gramadeg/review.html` lists them.
  - Words: base list `gramadeg/vocab.json`, built from the master list on Peter's Mac (Documents › Projects › Welsh) with `python3 tools/vocab_build.py welsh_vocab_master.tsv mnemonics.tsv`. Edits and words added on the phone are stored on the phone (and in its backup) and always win, so a new vocab.json only adds words. To copy phone edits and added words back into the master list: `python3 tools/vocab_sync.py backup.json welsh_vocab_master.tsv mnemonics.tsv`, then rebuild.
  - Memory pictures (`gramadeg/pics.js`): on the back of a card, "Add a picture" asks Claude (Snap key) for three scenes built on the hook and Gemini (Google AI Studio key, paid from the AI Pro monthly credit) to draw them; Peter picks one or asks for three more. The chosen 512 px picture is set as the word's `img` (a phone edit, so it is in the backup) and committed to `gramadeg/img/` here with the backup GitHub key, which therefore also needs Contents: read and write on PMc-apps. Until that works it waits on the phone and shows from the phone's cache. Note: `vocab_build.py` does not carry `img`, so a rebuilt vocab.json drops base pictures (phone edits keep theirs).
  - Anki history was imported once (12 Dec 2026) from `gramadeg/anki-history.json` via `tools/anki_import.py`; the app applies it only once.
- [Cathays commute](https://peterwmcdonald-prog.github.io/PMc-apps/cathays-commute/) – train planner between Dingle Road / Eastbrook / Penarth and Cathays Park 2. Timetable data sits near the top of the script in `cathays-commute/index.html`, with the TfW booklet dates it came from. TfW timetables change each May and December.

## Backup
Cymraeg and Streaks save to the private repo **pmc-data** (`cymraeg/backup.json`, `streaks/backup.json`). Every save is a commit, so any earlier version can be restored from the app's settings. Each app holds a fine-grained GitHub key that can only read and write pmc-data (Contents: read and write); the key stays on the phone and isn't in the backups. When the key expires, the app's backup line turns red: make a new key and connect again. Google Drive backup was removed on 12 Dec 2026.

## Icons
Every app icon carries the same PMc badge, bottom right. For a new app, make a plain 512×512 `icon-512.png` and run `python3 tools/add-pmc-badge.py plain-icon.png newapp/icons` to create all four badged icon sizes.

## Publishing
GitHub Pages serves the main branch. After changing an app, bump `CACHE_NAME` in its `sw.js` so phones pick up the new files.

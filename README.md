# PMc-apps
Claude-made apps. All apps: https://peterwmcdonald-prog.github.io/PMc-apps/ (`index.html` — add each new app there too).

- [Streaks](https://peterwmcdonald-prog.github.io/PMc-apps/streaks-app/) – habit tracker
- [Gramadeg](https://peterwmcdonald-prog.github.io/PMc-apps/gramadeg/) – Welsh grammar practice, plus a **Words** tab (vocab flashcards replacing Anki: FSRS scheduling checked against Anki's own engine). Words: base list `gramadeg/vocab.json` from `python3 tools/vocab_build.py welsh_vocab_master.tsv mnemonics.tsv` (edits and added words live on the phone and win; a new vocab.json only adds words); one-off Anki history via `python3 tools/anki_import.py "Welsh Vocab.apkg"` → `gramadeg/anki-history.json` (needs `pip install anki`). Questions live in `gramadeg/content.json` (units, plus a generated drill bank); to add units or regenerate the drills, edit and run `python3 tools/gramadeg_build.py`; `gramadeg/review.html` lists them all for checking. Progress auto-saves to Google Drive (Welsh → Gramadeg backups) via `tools/drive-backup.gs`, once its link is pasted into the app's Settings.
- [Cathays commute](https://peterwmcdonald-prog.github.io/PMc-apps/cathays-commute/) – train planner between Dingle Road / Eastbrook / Penarth and Cathays Park 2. Timetable data sits near the top of the script in `cathays-commute/index.html`.

Every app icon carries the same PMc badge, bottom right. For a new app, make a plain 512×512 `icon-512.png` and run `python3 tools/add-pmc-badge.py plain-icon.png newapp/icons` to create all four badged icon sizes.

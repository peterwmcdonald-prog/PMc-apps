# Memory GIFs: how to add a batch

Three silly looping cartoons for every word in the Cymraeg app, drawn by Claude in Claude chats. **Never use an API key or paid service for these.** Peter asked for them to be "as memorable / silly as possible".

## Steps
1. `git pull` main. `npm pack openmoji && tar xzf openmoji-*.tgz` in a scratch folder outside the repo.
2. `python3 tools/gif_next.py 30 [path to pmc-data/cymraeg/backup.json]` prints the next words that need GIFs, in order: most missed, then not yet started, then the rest. Without the backup it goes in ID order.
3. Write `gramadeg/gifs/src/batch-NNN.txt` (next free number). Never edit the order of an earlier batch: a chosen GIF is stored as `gif:<ID>:<0-2>`.
4. `node tools/gif_build.mjs <openmoji package folder>`: lists every mistake, or builds `gifs.json` and copies the drawings.
5. `python3 tools/gif_sheet.py /tmp/sheets <IDs>` and **look at every sheet**. Fix anything unclear, tiny, off-screen, blank or not matching its caption.
6. Raise `CACHE_NAME` in `sw.js` by one. Commit to a branch, open a pull request and merge it (`gh api`, REST only). Change nothing outside `gramadeg/gifs/` and that line.

## What makes a good one
- Cards are tested English→Welsh, so the GIF must link the **sound or word-family hook** to the meaning. The hook's thing must be DOING the meaning. At least one of the three stays close to the stored hook; the others can use a better sound-alike.
- One clear gag with a build-up and a twist: escalation, revenge, objects with faces, tiny beats huge, dignity lost. Three different ideas, not three versions.
- It must read in 4.5 seconds at phone size. Main thing 45–75 across, at most 3–5 items. Fill the frame.
- Nouns: make the object a character that does something linked to the sound.
- Check the Welsh and the sound is right: ll = HL, dd = TH, f = V, w = OO, u = EE. Never invent a word root.
- No words, letters or numbers in the drawing. Caption under 14 words, sound-alike and meaning in CAPITALS.
- Kind and clean: nothing gory, rude, cruel or about real people, groups or brands. Sad or sensitive words (die, ill, cry, war, church) get gentle ones.

## The language
```
V0088 taflu
Caption || item ; item ; item        (three of these lines per word)
```
The scene is 100 × 100, centre 50,50. Later items are drawn on top. Times run 0–100 (4.5 s, then it loops).

| Item | Means |
|---|---|
| `🐶 x y size` | any emoji (or an OpenMoji name with _ for spaces) |
| `box x y w h colour` · `ball x y r colour` · `line x1 y1 x2 y2 colour width` | shapes. A `box` is placed by its CENTRE; on a `line`, `to:` is a shift, not a place |
| `bg colour` · `floor colour` · `flash colour` · `len seconds` | background, ground at y 88, flicker, loop length |
| `water colour fy:LEVEL grow:NEWLEVEL@a-b` | liquid filling from below (level = y of the surface) |
| `lines x y size` | shout or impact lines |

| Move (add `@a-b`, or `@a`) | Does |
|---|---|
| `drop up inl inr pop` | arrives: from above, below, left, right, or pops out of nothing. Hidden before |
| `outl outr outu outd gone` | leaves |
| `to:x,y` `arc:x,y` | slides or lobs to a place. Can be chained |
| `shake hop wob pulse float orbit squash blink` | only during its times. `blink` hides it outside them |
| `spin:turns` `tilt:degrees` `grow:times` | adds up when repeated. `tilt` with no times = always at that angle |
| `show` | visible only during its times |
| `is:🐣@50` | turns into another emoji |
| `face:sad>happy@50` | drawn face that changes. happy sad angry shock sleep dizzy love smug cry yum dead scared. `fy:-5` moves it, `fs:.7` sizes it |
| `legs` `arms` | running legs, waving arms (for objects standing up) |
| `rain:12` `burst:10@50-75` | many copies falling, or flying out |
| `flip` `op:.5` | mirror, see-through |

Tips: put faces on objects, animal **heads** (🐻 not 🐄 side views) and people. OpenMoji people have blank faces, so give them one at `fs:.8`. Vehicles and animals mostly face left: `flip` to face right.

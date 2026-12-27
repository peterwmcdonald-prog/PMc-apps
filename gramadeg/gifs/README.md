# Memory GIFs: how to add a batch

Silly looping cartoons for words in the Cymraeg app, drawn by Claude in Claude chats. **Never use an API key or paid service for these.** Peter asked for them to be "as memorable / silly as possible".

## Steps
1. `git pull` main. `npm pack openmoji && tar xzf openmoji-*.tgz` in a scratch folder outside the repo.
2. `python3 tools/gif_next.py 30 [path to pmc-data/cymraeg/backup.json]` prints the next words that need GIFs, in order: most missed, then not yet started, then the rest. Without the backup it goes in ID order.
3. Write `gramadeg/gifs/src/batch-NNN.txt` (next free number). A chosen GIF is stored as `gif:<ID>:<0-2>`. To rebuild a word, take its old lines out and write ONE new line (in the newest batch file). The app then puts that GIF on the card by itself, once, even over a still picture (`gifAdopt` in pics.js; the old picture can be put back).
4. `node tools/gif_build.mjs <openmoji package folder>`: lists every mistake, or builds `gifs.json` and copies the drawings.
5. `python3 tools/gif_sheet.py /tmp/sheets <IDs>` and **look at every sheet**. Fix anything unclear, tiny, off-screen, blank or not matching its caption.
6. Raise `CACHE_NAME` in `sw.js` by one. Commit to a branch, open a pull request and merge it (`gh api`, REST only). Change nothing outside `gramadeg/gifs/` and that line.

## Lessons from Peter's feedback (27 Dec 2026). These come first
His verdict on the first 319 words: "not great for linking the image to the Welsh word". The model to copy is `V0239 llawn` in batch-006.
1. **The sound-alike must be the thing on screen.** *llawn* rhymes with CLOWN, so the picture is clowns. A gag about the English meaning alone teaches nothing.
2. **The sound-alike must DO the meaning.** Clowns make the car FULL. Cover the words: could you still say both the Welsh sound and the English?
3. **The caption starts with the sound link, and describes this picture.** "llawn rhymes with CLOWN. The car is so FULL of CLOWNS it falls to bits". The app prints it under the GIF. Change the word's stored hook in mnemonics.tsv to match.
4. **Build up, then pay off.** One at a time, worse each time, then it breaks. Use `len 6` or `len 7`. Hold the ending for a beat. A single event is not a gag.
5. **Build props from shapes if they must break.** An emoji car can't fall apart; boxes and balls can.
6. **No honest sound-alike, no sound GIF.** Family words (deintydd from dant) show the parent word. Words that are the same in English (bws) need no GIF.
7. One strong GIF per word beats three weak ones.
8. Keep ideas he has already picked. His earlier still pictures (pmc-data/cymraeg/pictures) show what he likes: PROF testing a bath, CAMEL cloud, CAR + EGG, drop too WIDE for the door.
9. Check strips of about 11 moments from start to finish, not one frame. Look for empty screens, things visible before they should be, and a last frame worth holding.
10. **Think hard about the Welsh pronunciation** (his words). Run `python3 tools/gif_sound.py` and compare the stressed vowel with the English word before drawing. Wrong ones it caught: sâl is SAHL not SAIL, gwydr is GWID-r not WIDER, llawr rhymes with TOWER not LOWER, trwyn is TROO-in not TRAIN. Watch: f = V, dd = TH as in "the", w = OO, u = EE, y = UH in the middle and IH/EE at the end, â/î/ô long, stress on the last syllable but one.
11. If only the spelling matches, the caption must say so: "looks like DEER (say DIE-ar)".
12. What stuck, of 12 shown: carreg (CAR + EGG), taflu (TOFFEE), tlawd (LOUD), llydan (LADDER). He wants: silly or unusual above all, pile-ups that collapse, crashes and explosions. A loose sound-alike is fine if it's funny.

## What makes a good one
- One clear gag with a build-up and a twist: escalation, revenge, objects with faces, tiny beats huge, dignity lost.
- It must read at phone size. Main thing 45–75 across, at most 3–5 items. Fill the frame.
- Nouns: make the object a character that does something linked to the sound.
- Check the Welsh and the sound is right: ll = HL, dd = TH, f = V, w = OO, u = EE. Never invent a word root.
- No words, letters or numbers in the drawing. Caption under 14 words, sound-alike and meaning in CAPITALS.
- Kind and clean: nothing gory, rude, cruel or about real people, groups or brands. Sad or sensitive words (die, ill, cry, war, church) get gentle ones.

## Set pieces: how most words are made (since 27 Dec 2026)
All 1,754 words have one GIF. 101 are hand-drawn (batch-006 llawn, batch-010). The other 1,653 are one line each in `gifs/scenes/gNN.txt`:
```
0545 fish 🦘 🍺 🐊 | cwrw: KOO-roo. KANGA-ROO likes a BEER
ID   set piece, its actors   | caption (sound first)
```
`*` after an object gives it a face. The 29 set pieces are functions in `tools/gif_scenes.py`: pile crash grow swallow rain chase reveal hammer rush launch seesaw slip multiply morph ride drop tug shout pot gift fish balloon domino bounce spin stick wake zoom march.
To change a word: edit its line, then `python3 tools/gif_put.py` and `node tools/gif_build.mjs <openmoji package folder>`. Never edit batch-1NN.txt by hand.
A word he still misses deserves a hand-drawn scene: write it in batch-010.txt and delete its line from `gifs/scenes`.

## The language
```
V0088 taflu
Caption || item ; item ; item        (one line per word; three at most)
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

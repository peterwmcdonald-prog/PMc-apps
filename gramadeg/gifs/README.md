# Memory GIFs: how to add a batch

Silly looping cartoons for words in the Cymraeg app, drawn by Claude in Claude chats. **Never use an API key or paid service for these.** Peter asked for them to be "as memorable / silly as possible".

## The method (28 Dec 2026). Follow it in this order, every time
Peter, 28 Dec: "Some of these gifs are rubbish… You did overwrite. You need a method for making better gifs and checking them." The bulk run of 27 Dec replaced three GIFs he had chosen, and most of it never showed the sound-alike on screen.

1. **Lock.** `git pull` both repos, then `python3 tools/gif_lock.py <pmc-data/cymraeg/backup.json>`. Every GIF on his own cards goes in `gifs/locked.txt` and the build refuses to change it. It also locks everything he rated 👍 and prints every 👎 with his reason: redraw those first, with a new idea that answers the reason, not a tidier version of the old one. (He rates on the card, or with Words → Extra practice → Rate GIFs. Ratings are `words.gifrate` in his backup.)
2. **Pick the words.** Binned first, then rough ones he misses most (`tools/gif_missed.py <backup.json>`). About 20 at a time, never hundreds.
3. **Find the sound before the joke.** Write down two or three English sound-alikes. Compare each with `python3 tools/gif_sound.py cy:clyfar en:clover`: stressed vowel first. Keep one you can DRAW: a thing or an action, not an abstract word.
4. **Write the brief in one line:** the SOUND thing does the MEANING, it gets worse, it breaks. If you can't, change the sound-alike.
   **Set it somewhere.** Peter, 28 Dec, on floating mouse and cat heads for *nifer*: "needs to be in a context to make it more memorable. As in lots of mice running out of a mousehole with a surprised person onlooking." So every scene has a place (a room, a bar, a street), something happening in it, and someone reacting. No heads on a blank background.
5. **Draw it by hand** in the newest batch file (`batch-0NN.txt`; delete its line from `gifs/scenes`). The set pieces are what went wrong; don't add more.
6. **Build**: `python3 tools/gif_put.py`, then `node tools/gif_build.mjs <openmoji package folder>`. Every GIF is now marked rough.
7. **Watch it**: `python3 tools/gif_strip.py /tmp/out <IDs>`. Cover the caption. Can you say the Welsh sound AND the English? Is each thing recognisable at phone size, on screen, and not early? If yes, add `V0274 looked clyfar` to `gifs/verdicts.txt`; if not, fix it.
   Verdict words: `looked`; `link` when the sound-alike is a real relative of the Welsh (awr = HOUR in *oriawr*); `rough` to fail one.
8. **Machine check**: `python3 tools/gif_check.py <openmoji package folder>`. A GIF is ready only if its sound-alike is close to the Welsh (0.45 or more) and is on screen (found in the drawing, or someone watched it). Add IDs to see the working. It must be run after every build, or the app shows everything as rough.
9. Raise `CACHE_NAME` in `sw.js`, branch, pull request, merge.

In the app: ready = “GIF ready: add it” (one tap). Rough = “Rough GIF: look first” (opens it, he decides). GIFs never go on a card by themselves.
(`npm pack openmoji && tar xzf openmoji-*.tgz` in a scratch folder gives the package folder. Phonetics: `pip install espeakng-loader phonemizer-fork`.)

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
All 1,754 words have one GIF. About 145 are hand-drawn. The rest are one line each in `gifs/scenes/gNN.txt`, and most of those are rough: the sound-alike is only in the caption. **Replace them by hand; don't add more.**
```
0545 fish 🦘 🍺 🐊 | cwrw: KOO-roo. KANGA-ROO likes a BEER
ID   set piece, its actors   | caption (sound first)
```
`*` after an object gives it a face. The 29 set pieces are functions in `tools/gif_scenes.py`: pile crash grow swallow rain chase reveal hammer rush launch seesaw slip multiply morph ride drop tug shout pot gift fish balloon domino bounce spin stick wake zoom march.
To change a word: edit its line, then `python3 tools/gif_put.py` and `node tools/gif_build.mjs <openmoji package folder>`. Never edit batch-1NN.txt by hand.
To hand-draw a word, write it in the newest batch-0NN.txt and delete its line from `gifs/scenes`.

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

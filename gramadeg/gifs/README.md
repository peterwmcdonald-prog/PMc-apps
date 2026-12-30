# Memory GIFs: how to add a batch

Silly looping cartoons for words in the Cymraeg app, drawn by Claude in Claude chats. **Never use an API key or paid service for these.** Peter asked for them to be "as memorable / silly as possible".

## The method (30 Dec 2026). Follow it in this order, every time
**Why it changed.** Peter, 30 Dec: "a lot of these GIFs are not working well… do a root and branch review". Of his first 16 ratings, the 29 stock storylines ("set pieces") got 0 👍 and 8 👎; hand-drawn ones 2 👍 and 6 👎. The old machine check had passed 11 of the 16, so it does not predict what works. His reasons split evenly: can't tell what it is, doesn't show the meaning, doesn't sound like the word. **Never use the set pieces again.**

1. `git pull` both repos. `python3 tools/gif_queue.py <pmc-data/cymraeg/backup.json> 15`: words he has turned down completely come first, with his reasons, then his started words, most missed first.
2. **Three different ideas per word**, not three drawings of one idea:
   - **A. The sound does the meaning:** RIVAL castles at WAR.
   - **B. A different sound-alike, or the real Welsh link:** lawr = DOWN + llwytho = LOAD; diffoddwr = fire extinguisher. Never invent a link. If the card's hook is a real link, use it.
   - **C. The meaning acted out so plainly nobody could miss it,** with the sound in the caption.
   Never reuse an idea he turned down, and answer his reason.
3. **Meaning first.** Cover the caption: would a stranger say the English word? A pun on the sound alone teaches nothing ("SWITCH ON TROY. Oh" was rejected). For actions, show before, the action, after: dark room, finger on switch, light.
4. **Sound:** `python3 tools/gif_sound.py cy:clyfar en:clover`, stressed vowel first. Loose is fine if funny. The caption starts with it.
5. **Drawing:** 2 to 4 things, the main one 40 to 60 across, in a place, with someone reacting, building up to a pay-off that holds. `len 7`. Feminine nouns: see below.
6. Write them in a text file outside the repo, `V0866 caption || drawing`, up to three lines a word, best first.
7. **Watch and blind test.** Draw strips of about 9 moments (tools/gif_strip.py after adding). Someone who hasn't seen the word or caption (a separate agent) says what is happening. If the English isn't in their answer, redo that version. Then check with the caption that sound and picture match, and nothing is on screen before its time.
8. `python3 tools/gif_add.py <file> <backup.json> <openmoji package folder>` puts them in, keeps his picks, builds, checks and locks. (`npm pack openmoji && tar xzf openmoji-*.tgz` gives the folder; `pip install espeakng-loader phonemizer-fork`.)
9. Branch, pull request, squash merge. No `sw.js` change is needed when only GIFs changed: the app fetches gifs.json afresh each time he comes back to it.

**In the app:** 👎 is about one version. The next version replaces it on the card at once. After the last one the word goes on the redraw list (`words.gifno`, `words.gifwait` in his backup), and the new versions go straight onto the card when they arrive, with a message. 👍 locks a version. GIFs never go on a card he didn't add one to.

## Feminine words (30 Dec 2026)
Peter wants a GIF to show when a word is feminine; nothing for masculine. He turned down a pink frame and outfits laid over the old GIFs: "We need to bring feminine into the gif cartoon itself."
So for every feminine noun **the thing the word means is a SHE, and what she does is the joke**, still tied to the sound: the lady DRAGON DRIES her hair with fire; Lady EGG gets hit by the CAR and she's a STONE; the CUNNING lady RABBIT blows the fox a kiss. Vary her (bride, mother, queen, diva, mermaid, shopper), don't reuse one trick. In a masculine word's GIF, don't give the main thing these cues. Models: batch-014. The openmoji straw hat looks like a man's: use a bow, a crown or lipstick.
He allowed redrawing the feminine ones on his cards, once (30 Dec). They are locked again.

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

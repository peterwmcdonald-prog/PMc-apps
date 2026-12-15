# TEST: check these Welsh flashcards

You are reviewing flashcards for an adult learner in Wales, between Sylfaen and Canolradd level, on a southern-Welsh course. Find anything wrong or misleading. Do not rewrite cards that are already correct.

## Files
- `words_01.tsv` onwards: full cards, about 130 each, tab-separated.
- `index.tsv`: every word on one line (for the second pass).

If you have the files attached, use those. If you only have this repository or a link, read them from the `test/` folder.

## Columns
`id` · `en` English prompt · `sense` hint shown with the English to separate similar words · `cy` Welsh answer · `type` · `g` gender (m/f) · `pl` plural · `n` northern form · `s` southern form · `exCy` / `exEn` example and translation · `notes` · `also` other meanings · `hook` memory aid

## How the cards are used
Cards are tested both ways: Welsh to English, and English to Welsh. In English to Welsh the learner sees only `en`, the word type and `sense`, so those must point to exactly one answer.

## Pass 1: one batch at a time
Check every row, in order, for:
1. Is `cy` the normal, current Welsh for `en` in this sense?
2. Gender and plural.
3. Northern and southern forms: correct and not swapped.
4. `exCy`: natural modern Welsh, correct mutations, uses the word in this sense; `exEn` matches it.
5. `notes` and `also`: factually true.
6. Verbs: `notes` start with the stem and the past forms (e.g. `Stem gwel-: gwelais i, gwelodd e`), or say the verb is irregular or has no stem. Check every stem and form.
7. `hook`: any pronunciation or meaning it implies is right. It is meant to be silly; don't judge the style.

## Pass 2: words that can be confused (use `index.tsv`)
Find groups with the same or overlapping English (such as class / lesson / course) where `en` plus `sense` would not tell the learner which Welsh word is wanted. Propose a short `sense` for each. A `sense` must not contain the Welsh answer.

## Rules
- Check doubtful points against a reference (Geiriadur Prifysgol Cymru, Geiriadur yr Academi, Gweiadur) if you can browse. Say in `reason` if you could not verify.
- Standard spoken-standard Welsh as taught to learners, not literary Welsh. A valid regional variant is not an error.
- Never change an `id`. Don't suggest new words.

## Output
One tab-separated code block, nothing else in it, with this header:

    id	field	current	proposed	severity	reason

- One row per field changed. `field` is a column name from above.
- `current` must be copied exactly from the file (blank if the field is empty).
- `severity`: `error` (wrong), `confusing` (could mislead) or `minor`.

After the block, state the first and last id you checked and how many rows, so gaps show up. If there is nothing to change, say so with the same counts.

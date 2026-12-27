# Handover: one language on a page (branch fix/one-language)

State: 2026-12-27, main 1.93 is merged in. Local runs were stopped on request, the rest is for a cloud session. Not merged into main, not published.

## Cause

`geoguessr/learn/tools/translate.js` skipped every string that looked like code (the filter `same` in `tools/de/code.js`, and every single lowercase word) without a word. `user#123 has been asked.` looked like a css selector, so it stayed English and nothing was red.

## Lock 1: the build

- Where: `geoguessr/learn/tools/translate.js`, `texts.js` (place in the syntax tree), `english.js` (what counts as English), list `tools/de/not_text.txt`.
- `same` is gone. A string is free only if its place shows that nobody reads it (`querySelector`, `classList`, comparisons, keys, `case`, ...). Everything else needs a translation in `ui.txt`, `pages.txt` or `data.txt`, or a line in `not_text.txt` below its script or page. If not: `translate.js check` is red with file and string.
- `not_text.txt` counts ("3x done"): one more use is red, an unused line too. Text between tags cannot be put into the list, only translated.
- German data and finished pages are read again for English.
- To take in new code words: read the "missing" lines one by one, then edit `not_text.txt`.

## Lock 2: the browser

- Where: `tests/language.js`, loaded by `tests/browser.js`, so it is in every suite. It reads visible text, title, alt, aria-label, placeholder, document.title, canvas text, alert/confirm/prompt, share, clipboard and notifications.
- English on a German page is `FAIL not German: ...` at the end of the suite; German on an English page too. Exceptions: names in `not_text.txt` and `FREE` in `language.js`.
- `tests/language_test.js` walks the German pages with a faked store: `language_1` to `language_8` in `tests/run.js`, groups `language-1` and `language-2` in `tests.yml`.

## Found and translated

- Friends: "user#... has been asked." Quiz: hint "from A to B". Lesson: "... is marked in yellow", region/group. Map: "Back to the whole map", "to" in number ranges. Duel: "or". Profile picture: "points".
- World clues: yes/no, white/yellow/unknown, square/tall, "Unchanged.", "Cyrillic". USA: "Plains", "New England", "Cactus", "White triangle pointing down". Mexico City, State of Mexico, Newfoundland and Labrador, names in the clues and languages of India.
- 19 sentences in road-letters-spain, labels of photos and guides, "Public domain", "Official rule for city roads (BOE)", joined names ("Cape Town, Stellenbosch"), Botswana, Tenerife, Douala, Yangon, "South Australia" (also in two days of the quiz of the day).

## Suites

- On 1.93: `lang_test` flag,windows; `language_test` source,start,friends / device / errors / duel,daily,rest. All passed.
- On 1.92, not repeated on 1.93: `language_test` party and lobby, `many_test`, `preview_test`, `lang_test` overview,states,cantons. All passed.
- On 1.91, not repeated: `language_test` pages_1, pages_2, round_1, round_2. All passed.
- On 1.89, not repeated: `lang_test` phone, world, road-l, clues, pole, languages, provinces, kabupaten, road-numbers, plates, country-codes, bollards, chevrons, poles, pairs, writing, departments, highway; `hints_test`; `nav_test`. All passed.
- `look_test`: `daily` stops with "No element found for selector: #learn". Main 1.91 does the same without this branch. The rest passed; last run on 1.91.
- `lang_test` flag,windows was red on main 1.91 as well: false alarms for "QR-Code zeigen" and "Gib den Code einer Party ein.". Both are exceptions in `lang_test.js` now.

## Open

1. The proof is not done: put back (a) the old friends bug, (b) a lowercase word, (c) a text only on a page, (d) a text from parts. Show that lock 1 and lock 2 each catch what they should, then remove them.
2. `bash tools/release/build.sh` was not run on this branch. It must end with ALL PASSED; commit what it generates. Only `translate.js` ("460 files, 0 problems") and `daily.js` ran on 1.93.
3. All suites on GitHub. Not run here with lock 2: those with their own store (friends, chat, live, party, sync, daily, ...). They may show new English texts or false alarms.
4. Times of `language_1` to `language_8` on GitHub: each must stay below 4 minutes.
5. The branch has several "wip" commits. Squash when merging.

Not covered: states that no suite opens, words that are the same in both languages, and local names that stay as they are by choice.

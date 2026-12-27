# Handover: one language on a page (branch fix/one-language)

State: 2026-12-27, try/1.97 is merged in. Finished and tested in a cloud session. Not merged into main, not published.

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

## Proof

Put back one at a time on the final code, then removed. Each one was caught by both locks:

- the old bug with the friends request (`user#... has been asked.` without a translation)
- a new lowercase word ("ready"), and one that is on the list as a class ("done", counted)
- a text that stands on one page only
- a text built from parts ("You know " + few + " countries " + ...)

## Found since then

- Phone codes of Argentina: "und parts von Chaco". "parts" was on the list of what is no text by mistake.
- The page about the move (`tools/move/leave.js`): the name of the tab stayed English in German.
- German list of sources: "Queensland Government".
- `not_text.txt` ignores the number behind `?v=`, or every release would turn it red. `translate.js` runs on Node 22 again.
- False alarms were names and messages in the tests that are English words: the tests use other ones now. Exceptions in `language.js`: "Start in", the address of the site, the two lines of `moved.html`, the codes of the emojis.

## Open

- `overlap_duel`: with 360x640 on the phone codes of Argentina, "Back to the lobby" lies on the buttons of the map after a won duel. New between 1.95 and 1.97, not from this branch.
- Red on main as well, on Linux: `many` (zoom out with the right button), `overlap_duel` (floating points over a text, now and then), lessons on a phone ("Esc closes, the button remembers the chapter"), quizzes ("Play button, 0 link(s) below it").
- On a slow machine `live` and `overlap_8` run out of time beside other suites: start them alone.
- The branch has several "wip" commits. Squash when merging.

Not covered: states that no suite opens, words that are the same in both languages, and local names that stay as they are by choice.

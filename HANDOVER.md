# Task for the session that goes on here

1. Merge `origin/main` (1.51). Both sides changed `teach.css`, `map-quiz.css`, `look.css`, `quiz.js`, `map-quiz.js` since 1.49, keep both. 1.50 brought a countdown before every quiz and a lobby button (`#count`, `#dpill` in `duel.css`).
2. Overlaps, the owner's most important point: on phones the app is hard or impossible to use in places because parts of the interface cover each other. Find all of them, on every kind of page and in every state, at 320, 360, 390 and 430 px, landscape, tablet and desktop, English and German, including duel windows, chat, countdown, notes, search, profile and points window. Fix the cause, not each case alone. Set layout rules (proposals below), write them into `geoguessr/learn/QUIZ.md`, put the layers into variables in `theme.css`, build `tests/overlap_test.js` and list it in `tests/run.js` and `.github/workflows/tests.yml`. Prove once that it finds an overlap made on purpose.
3. Finish the look: `duel.css` (now part of this branch), `icon.svg` in the new colors, the failing check in `tips_test.js`, the ring boxes in the picture viewer, contrast measured again.
4. Run every suite through the `Tests` workflow on this branch and fix what fails.

Do not change behavior in `live.js`, `duel.js`, `picker.js`, `sync/worker.js` beyond what an overlap needs, other branches work there. `redesign-tools/` goes at the end, too.

Rules for all branches: English and German (`tools/release/README.md` on `main`), 0 German problems. Commit and push to this branch after every finished step, never to `main`; no merge into `main`, no pull request. Generated German files, the version note and `?v=` numbers stay out of the commits, they come at the merge; propose the note line (EN and DE) in the report. No personal data, this repository is public. Compare failing suites with the latest run of `main`. Answer the owner in German, short. At the end remove this file and report: what changed, test results, what is open.

---

# Handover: redesign of the learnable maps in a game look

Branch `feat/redesign`, 3 commits on top of f06a985 (version 1.49), nothing pushed. Written on 2026-12-26, when the work moved from the local PC to the cloud.
Paths below are inside the repository, `learn/` means `geoguessr/learn/`. 

## Goal
The whole site (overview, quiz pages, quiz options, lessons, result, profile, points window, patch notes, dialogs, tooltips, maps) feels like one game, in the visual world of GeoGuessr: dark violet, strong depth, italic heavy headings, green "go" buttons. Dark is the main look, light is the same by day.

Added later by the user: find and fix interface parts that overlap, above all on phones, where some places are hard or impossible to use, and set layout rules plus automatic checks so that it does not come back. Nothing of this second part is built yet. See "Overlaps".

Limits from the task:
- Own code and own drawings only: no font, logo, picture, avatar, badge, sound or stylesheet of GeoGuessr. Name and credits stay.
- Minimum text. Nothing in header or sidebar may jump. The same UI on all quizzes.
- Colors that carry meaning (code groups, real signs) keep it.
- 320 px to desktop without a horizontal scrollbar. Text contrast AA.
- Animation only with transform/opacity, off with reduced motion and with `body.still`.
- No filter or shadow on SVG map paths, no backdrop-filter over the map.
- `vietnam-provinces.html` is archived, leave it alone.
- Not to be edited on this branch, the main session changes them: `learn/live.js`, `learn/duel.js`, `learn/duel.css`, `learn/picker.js`, `sync/worker.js`.

## Design decisions
All values are variables in `learn/theme.css`; its first comment names the roles. Use the variable, never the number.

| Role | Dark | Light |
|---|---|---|
| `--bg` deep box, page | #15112f | #ece8fc |
| `--panel` raised surface | #271f5b | #fff |
| `--pane` side panel, windows | 168deg #352a78, #231b52 38%, #191440 | #fff to #f5f2ff |
| `--rim` frame of windows | #6d60c9 | #b3a3f2 |
| `--line` quiet line | #463c8c | #d3ccf1 |
| `--ink` / `--soft` text | #f7f5ff / #bcb5ea | #1e1749 / #574f86 |
| `--accent` link, choice | #ad90ff | #6a3fe0 |
| `--sel` chosen button, white text | #7f56ea to #5f38cc | same |
| `--go` main button, `--go-ink` its text | #a6ee5f to #68c045, #10260a | #a6ee5f to #74cb48, #10260a |
| `--plate` / `--plate-line` other buttons | #51469f to #3b3182 / #7a6ed3 | #fff to #efebff / #c3b7f2 |
| `--sun` / `--sun-ink` "Teach me", milestone | #ffd45c to #ffab2e / #2b1600 | same |
| `--good` / `--bad` text | #93e457 / #ff7d8a | #2b7517 / #c4243b |
| `--good-fill` / `--bad-fill` surfaces, map areas | #7bd347 / #d8344a | #5cbb33 / #d8344a |
| `--ask` asked area / `--mark` solution | #42c0ff / #ffc628 | #0f8be6 / #ffcb3d |
| `--done` solved before / `--hot` streak | #4d9447 / #ffab4d | #95d780 / #ad4a05 |
| `--sea` `--plain` `--idle` `--stroke` map | #110d28 #584e9f #3a307a #130f2d | #d6d8f8 #bcb2e8 #cdc5f0 #2c2264 |
| `--card` list cards / `--off` empty bar | #40358c to #2a2162 / #3b3274 | #fff to #f0ecff / #d3ccf1 |
| `--tip` tooltip / `--veil` behind windows | #0d0a1f / #080518c4 | #17122f / #1a1240a6 |

- **Header:** night in both themes. `body>header` sets the variables again, so everything that hangs on it (search hits, notes, language list) is dark too.
- **Type:** Nunito, SIL Open Font License 1.1 (`learn/fonts/OFL.txt`), variable 400 to 1000, upright and true italic. Self-hosted woff2 in three subsets (latin, ext with Vietnamese, cyrillic), 24 to 47 KB a file; `unicode-range` loads only what a page needs. Other scripts fall back to system fonts.
- **Weights:** body 500 15px/1.45, bold 800, headings 900 italic, buttons 800 italic. All digits are equally wide, so `--num` equals `--font` and there is no monospace font outside `duel.css`.
- **Font preload:** `learn/lang.js` preloads the two latin files, only on http(s). On file:// the preload is an error.
- **No `text-transform: uppercase`:** it changes `innerText`, which tests read, and makes long German words wider.
- **Buttons:** pill (radius 99px), padding 8px 16px, 1px frame, `--edge` for depth, press = scale .97. Green only for the one main action, yellow for "Teach me" and milestones, violet gradient = chosen, dark inset = not chosen.
- **Panels:** radius 18px for windows and cards, about 9 to 12px for things inside, `--pane` with a `--rim` frame. Values and lists sit in dark insets (`--bg`).
- **Rest:** progress bars are slanted. Overview and patch notes have a still sky (`--sky`, `--stars`) in one fixed pseudo-element, on pages with `header.top`.

## Done, file by file
- `learn/theme.css`: rewritten, everything above.
- `learn/overview.css`, `quiz.css`, `map-quiz.css`, `picker.css`, `teach.css`, `history.css`, `look.css`: restyled on the variables. Phones: smaller title and mode buttons up to 345 px, narrower picture in the list cards up to 400 px, filters in one row at 320 px.
- `learn/quiz.js`: only `inkOn` and the new helper `light()`. They pick white or dark text on a group color, whichever is easier to read.
- `learn/history.js`: colors and font of the shared picture. `learn/journey.js`: one color. `learn/lang.js`: font preload.
- `learn/fonts/`: 6 woff2 files and the license.

## Open, file by file
- **Overlaps and layout rules:** see below. The biggest open part.
- **`tests/tips_test.js`:** 1 of 18 checks fails, "profile: 0 of 29 completed ... covers text Your points now". The tooltip of a level medal lies over the heading of the points window (`.ptip`). Cause not looked into, not compared with 1.49.
- **`learn/duel.css`:** see "Leftovers for duel.css".
- **`learn/look.css`, `look.js`:** in the picture viewer the ring boxes 1 and 2 lie outside the picture at 1440 px. Not compared with 1.49.
- **`icon.svg`:** still blue (#1f5fbf). Needs a decision.
- **`geoguessr/README.md`:** does not mention the new variables and the fonts yet.
- **`learn/version.js`, all `?v=` numbers and `geoguessr/de/`:** not touched, the main session does this at the end. Changed files that need a new number: all css files named above, `lang.js`, `history.js`, `journey.js`, `quiz.js`. Until then `data_check.js` reports the German pages as out of date. I ran `translate.js` to try it (158 files, 0 problems, then `data_check.js` passed) and took the result back.

## Leftovers for duel.css
The duel windows follow the variables, but these places have fixed values:
- `#e8590c`, `#f08c00`, `#c2570c`, `#ffa94d`, `#a86f00` (22 places): use `--hot` for text and symbols, `--mark` for bars and frames. The dark rules with `#ffa94d` are then not needed.
- `#duel`, `#leave`: `--pane`, a 2px `--rim` frame, radius 18px, and `--veil` for the backdrop instead of `#0b1118..`.
- `.kick.sure` and `.seat .yes`: white text on `--bad` / `--good` is too weak in dark. Use `--bad-fill` with white, `--go` with `--go-ink`.
- `.wnow` uses `--accent`: use `--ask`. `.wok`, `.wbad`: use `--good-fill`, `--bad-fill`.
- `.dteam` and `.lset` with `aria-pressed=true`: `--sel` with white text.
- `#dcode` and other monospace fonts: `var(--num)`. `.count b` (countdown): `--mark` or white, 900 italic.
- Lobby, chat and result of a duel were never looked at on a phone on this branch.

## German strings
None. The redesign added no visible text.

## Overlaps

### Known places
Seen in screenshots of this branch unless noted. The screenshots at 320 px were 640 px high; real phones with browser bars have less.

| Page | Width | What |
|---|---|---|
| quiz, options open | 320 | Header, map and the fixed foot leave about one row for the list of parts ("All states"). The others are only reachable by scrolling in that strip. The most cramped place I know |
| quiz, small area asked | 320 | The enlarged window (`#lens`) covers about a third of the map, and with it areas that may be the answer |
| quiz and lessons | 320, 390 | `#zoom` (+, -, full view in a row) covers the top left of the map and names there (Denmark, Netherlands). `#style` (Road map) covers the bottom left (France, Switzerland) |
| Argentina, Japan, world | 320 | `#ver` (patch notes, 30 px) lies on the right end of the hint line `#tip`. On Argentina also at 390 |
| Argentina phone codes | 320 | Town names cover code numbers: General Pico over 26, Santiago del Estero over 37. The end of the title touches the tap area of the flag |
| overview, world map | 320, 390 | Country names cover the small countries below them, in Europe nearly all; `+ -` covers Australia. Hitting the right country is luck, the list below the map is the way out |
| overview, list | 320 | `#cats` (filters, topics) sticks in two rows. The topic row is cut off at the right and nothing else shows that it scrolls. "Continue with" needs five lines for the name |
| Japan | 320 | The header needs three rows, same in 1.49 |
| world quiz | 320 | Four mode buttons at 11px with 3px side padding: in one row, but narrow |
| result | 320, 390 | The buttons after the summary ("Retry missed" and the ones below) are below the fold |
| lesson | 320 | The foot cuts off the card above it until one scrolls |
| profile | see `tips_test.js` | Tooltip over the points window |
| tap sizes | 320 | `#zoom` buttons about 38 px, "Explore" about 32 px high (measured from pictures) |

Not looked at on phones: duel (lobby, chat, countdown, result, emojis), points window at 320, search hits, notes, language list, picture viewer, share window, whether the `#acard` sheet covers the tapped country, landscape, the on-screen keyboard together with fixed parts, German texts (longer words), the notch area (`env(safe-area-inset-*)`).

### Layers now

| z-index | Element | File |
|---|---|---|
| -1 | sky, fixed | theme |
| 2 | `#zoom` and `#unfold`, `#style`, hovered country name | quiz, map-quiz, overview |
| 3 | `#cats` sticky, `#acard` on desktop, `#profile .x` sticky, `.plus1`, `#hud` sticky in map-quiz | overview, picker, map-quiz |
| 4 | `#lens`, `#ver`, open country name | quiz, map-quiz, theme, overview |
| 5 | `#hud` sticky in quiz (3 in map-quiz), `#hits`, `.ptip` | quiz, overview |
| 9 | emojis next to the other player | duel |
| 15 | `#lead` fixed | picker |
| 20, 21 | `.top` (header of the overview); `#tback`, `#teach` fixed | overview, teach, map-quiz |
| 30 | `#acard` as a sheet on phones, fixed | overview |
| 60 | `#lktip` fixed | look |
| 61, 62 | `#langs`, `#notes`; `#lang`, `#me` | theme, overview |
| 99 | `.emofly` fixed | duel |
| 9999 | `#confetti` fixed | picker |
| top layer | modal dialogs, popovers such as `#bubble` (fixed) | above all of these |

`#ver.left` is fixed too (bottom right on the overview, normal flow up to 700 px). Whatever is not in the top layer lies below an open modal dialog, no matter which number it has. Numbers in `header` count only inside it where the header has its own layer (`.top`).

### Rules I would set
1. One list of layers as variables in `theme.css`, for example `--z-map:2; --z-stick:5; --z-head:20; --z-sheet:30; --z-lesson:40; --z-pop:60; --z-fx:90`. No bare number in any other file; `data_check.js` can look for them.
2. The map has fixed places: top left zoom, bottom left map style, bottom right patch notes. Each corner holds one thing. The start view keeps these corners free, and the lens takes the corner farthest from the asked area.
3. On phones at most one fixed bar at the top and one at the bottom, together no more than 35 % of the height. Everything else is in the normal flow.
4. In the quiz options on phones the map goes away or gets very low, so that at least three rows of parts show.
5. Tap areas at least 44 x 44 px (the drawn button may be smaller), 8 px apart.
6. A row that scrolls sideways shows it with a fade at the edge.
7. Fixed parts at the bottom add `env(safe-area-inset-bottom)`; heights use `dvh`, not `vh`.
8. A map name that would cover a number or a smaller area is left out until one zooms in.
9. A new absolute or fixed part only together with a case in the overlap test.

### Automatic check I would build
`tests/overlap_test.js`, for each page type at 320x568, 360x640, 390x844, 844x390 and 1440x900, English and German. States: start, options open, question, wrong answer, lens open, result, lesson, search, country sheet, profile, points window, duel lobby.
- Every visible button, link and input: after scrolling it into view, `elementFromPoint` in its middle and near its four corners gives the element itself or a child.
- Boxes of fixed, sticky and absolute parts do not cut each other, except pairs on a short list with a reason.
- Tap area at least 44 px, no text cut off without an ellipsis, no page wider than the window.
- The visible part of a scrolling list is at least 120 px high.
- During a question the asked area is not under `#lens`, `#zoom` or `#style`.

`tests/tips_test.js` already finds what lies below a tooltip; that code can be used again.

## Checked
**Screenshots I looked at:** most surfaces at 1440 dark; overview, profile, quiz start, options, wrong answer, result and lesson at 1440 light; 12 surfaces each at 390 dark and 390 light; 11 at 320 dark. No horizontal overflow and no page errors were reported. After the last small changes (colors of levels, streak and check mark; list a few px higher) no new pictures were taken.

**Suites, last result.** Those with * ran before some of the later style changes.
- over 64 ok*, atlas 80 ok*, size 44 ok*, bars 34 ok*, fit phone-codes 130 ok*, fit road 60 ok
- An earlier run of atlas had 1 failure, "run 0 Cannot read properties of null (reading 'hidden')". It did not come back; cause unknown.
- steady, all four parts: 148, 164, 164, 144 ok
- result, all four parts: 26 ok each
- history (pages) 74 ok, feel 20 ok, look 405 ok, likes 17 ok
- tips 17 ok, **1 failed**, see "Open"

**Contrast:** a script measured the visible text of about 30 surfaces at 1440 and 14 at 390, in both themes. Its last run still found level badges 1 and 4 at 4.4 to 4.5 (light), the check mark on a chosen button at 4.48 and the streak number at 4.08 (light), where 4.5 is needed. I changed these colors afterwards and did not measure again. "Road map" on the map style button is white on a picture; the script cannot judge that.

## Not checked
- Suites for quiz, lessons, clue, hover, journey, glide, zone, near, zoom, rush, level, version, live and duel: not run on this branch.
- 320 px in light, tablets, landscape, real phones, Safari, Firefox.
- German pages in the new look, except with `data_check.js`.
- Reduced motion and `body.still` with the new hover effects.
- Speed of the map pages.

Two kinds of early screenshots ("connect", "duel") reached the real sync store and made pairing codes and lobbies there, which expire after 30 minutes. A script must set `SYNC_API` to a local store.

## Helper scripts
`redesign-tools/` on this branch: `shots.cjs` (screenshots of about 50 named states), `audit.js` (contrast), `subset.py` (made the font subsets). Remove the folder and this file before the merge.

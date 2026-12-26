# Task for the session that goes on here

1. Do the next steps below in their order. In `live.js` only short calls beside the existing `nudge(...)` calls, `feat/friends` works in that file.
2. `duel_test.js` ("ahead", "behind") also failed on `main` 1.50 and 1.51 on GitHub's slow machines, so the sounds are probably not the reason: confirm it. `feat/friends` fixes that test.
3. Nobody has listened yet. Make it easy for the owner: a page `geoguessr/learn/tools/sounds.html`, linked nowhere, with a button for every sound and mood.
4. The whole `Tests` workflow on this branch.

Rules for all branches: English and German (`tools/release/README.md` on `main`), 0 German problems. Commit and push to this branch after every finished step, never to `main`; no merge into `main`, no pull request. Generated German files, the version note and `?v=` numbers stay out of the commits, they come at the merge; propose the note line (EN and DE) in the report. No personal data, this repository is public. Compare failing suites with the latest run of `main`. Answer the owner in German, short. At the end remove this file and report: what changed, test results, what is open.

---

# Hand-over: sounds and music (`feat/sounds`)

Delete this file before the branch goes into `main`.

## State
- Based on version 1.49. `main` is at 1.51 by now. Nothing is merged, nothing is published.
- `geoguessr/learn/sound.js` makes 29 sounds and 6 moods of music in code. How it works is said at its top and in `geoguessr/README.md`.
- Defaults: sounds on at 60 %, music off (35 % once it is switched on).
- Options: quiz options, profile, speaker on the map, key M. Saved in `learn.sound`, on this device only.

## Next steps, in this order
1. **Merge `main` into the branch.** Conflicts: the script line of the `learnable-*.html` pages (keep the version numbers of `main` and add `<script src="learn/sound.js?v=1"></script>` after `version.js`) and the end of `learn/tools/de/ui.txt` (keep both sides). New pages need the script tag, too: `sound_test.js` names every page without it.
2. **Fit it to the duel of 1.50 and later.** Found by reading the code of 1.51, not tried:
   - The countdown is now `Round.count` in `round.js` (element `#count`) and calls `Sound?.play?.("count", n)` itself. `sound.js` still looks for `#duel .count b`: that part of `look()` can go. The second argument of `play` should be an object, such as `{left:n}`. A plain number does no harm.
   - From another tab the start of a duel is silent now, because `count` is not one of `CALLS`. Next to `nudge("The duel starts")` in `live.js`: `if (document.hidden) window.Sound?.play("match")`.
   - A normal round has a countdown, too. `begin()` plays `start` at the same moment as the first number. Better: no `start` when `Q.lead` is set, and `go` when the countdown is over.
   - Time rush: `Round.ask` runs a second time inside `round.js` after the countdown. The wrapper does not see that call, so the ticks of the first question may come too early.
   - The lobby can be put aside (`#dpill`). Join, ready, knock and chat are read from the open window `#duel`, so they are silent then. Best: one short call beside each `nudge(...)` in `live.js` (`join`, `ready`, `knock`, `chat`), and remove the matching lines from `look()`, else they are heard twice.
   - A guest can suggest a quiz: `Sound.play("invite")` would fit.
3. **Correct the duel part of `tests/sound_test.js`** to match: it expects `count,count,count,go` and the old window. In the tests the countdown before a normal round is off (`navigator.webdriver`) unless `window.COUNT` is set.
4. **Publish:** run `node geoguessr/learn/tools/translate.js`, raise `?v=` of `theme.css` and `profile.js`, add an entry in `learn/version.js`.

## Shared files that were touched
`learn/profile.js` (one insertion in the footer), `learn/theme.css` (a block at the end), `learn/tools/de/ui.txt` (7 texts at the end), the script tag in 53 pages, one line each in `README.md`, `QUIZ.md`, `tests/run.js` and `tests.yml`. The engines, `live.js`, `duel.js`, `picker.js`, `round.js` and the lessons were not touched.

## What sound.js relies on
- Global functions that are wrapped: `answer`, `hint`, `begin`, `finish`, `plusOne`, `lessonEnd`, and `Round.ask`, `Round.stop`, `Duel.redo`.
- Page elements that are watched: `#duel .seats .seat`, `.seat span.yes`, `.lcrowd .wchip`, `.lwait .lknock`, `.llog p`, `.emofly`, `#hud .versus`, `#teach .tmsg .no`.
- If one of them is renamed there is silence, no error.

## Tests on GitHub (run 51969941194, this branch on 1.49; the group `play` ran twice)
| Suite | Result | Reason |
| --- | --- | --- |
| `sound` | passed, 87 checks | |
| `data` | failed | expected: the German pages are made at the publish |
| `bubbles`, `lessons_3`, `german_2` | failed | the same checks fail on `main` 1.49 |
| `live` | failed twice | "chat: chat below the result" and "host 1366: seen before it is chosen" also fail on `main` 1.49. **Open:** "name: the same number the next time" failed once, in the second run only |
| `duel` | failed twice | **Open.** First run "level" and "behind, one of three was wrong", second run only "behind". It passed on `main` 1.49, so this branch may be the reason. The check measures after fixed waits (`duel_test.js`, "ahead or behind while playing") and the rival was one answer further than expected, which also happens on a slow machine: alone on a PC it passed on this branch, under load it failed. To find out: run `duel` a few times in the cloud with and without the script tag of `sound.js` |

## Not checked
- How it really sounds: nobody has listened yet. Only loudness, length and gaps were measured. Volumes are in `FX` and `MOODS`.
- Real phones, Safari and Firefox.
- The sounds together with the duel of 1.50 and later.

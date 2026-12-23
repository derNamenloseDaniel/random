# "Teach me" for the pages with `quiz.js`

`learn/teach.js` and `.css` add the button and the lesson to every page that has `lesson` in `window.LEARN`. Load both after `quiz.js` / `quiz.css`. From coarse to fine: explain, then one part at a time, each with a short exercise ("Try it"). A missed one comes back, and only a click on the right place goes on.

`lesson` is a list of slides:

| Slide | Shows | Exercise |
| --- | --- | --- |
| `{intro:1}` | `intro` of the page, in the middle. A photo in it gets its own column | none |
| `{parts:true}` | all groups with their names on the map | click the group with this name |
| `{parts:{id:{n, t, g, h}}}` | own parts: name, text, group or groups, hue | the same |
| `{words:[[word, pattern, text]]}` | items whose name fits the pattern | which group is it in? |
| `{g:"group"}` | one group with its items and hints. The text is `k` of the group | click the item |
| `{keys:[...]}` | these items | the same |
| `{pick:true}` or `{pick:[groups]}` | one group at a time, chosen with buttons. With `regions` in `LEARN` also one region at a time | the same |
| `{pick:[groups], split:true, ask:"name"}` | the regions of a group | click the region with this name |
| `{t, html}` | all items | click the item |
| `{end:1}` | what to do next, starts the quiz. Must be the last slide | none |

For every slide: `t` title, `html` text, `layer` (default: the first one), `ch` name of the chapter that starts here, `word` what a part is called, `task` own text for the exercise, `plain:1` no labels.

- `ways:[["42 43 44 45 46", "Paraná: from the middle to the top, then left and down."], ...]` in a group: how to walk through it, one line on the map after the other. The slide shows these lines instead of a hint per item, the exercise asks along them first (they grow with every right answer) and then mixed. "In order" in the quiz follows them too. `k` is then the headline, one short sentence. Only where there really is a pattern: Mexico has none.
- `whole:true` in a layer: its areas cover several states. Their outline is bold, the state borders inside are thin and dashed.
- Every slide with an exercise is a chapter to stop after. The list at the top shows what is done, the button goes on at the next one.
- The button remembers the chapter ("Teach me (states)"). `?teach` in the address opens the lesson.
- More than 16 items are asked in rounds of 12, what was found without a mistake is ticked off (`lesson` in the storage of the page).
- `regions:{id:{g, n, t}}` and `regionOf(key)` split large groups, see `learnable-districts-germany.html`.
- No lesson for Austria and the provinces of Canada: with 9 and 13 areas the quiz itself is the shortest way.
- Test: `node tests/run.js lessons_1 lessons_2 lessons_3`. Argentina and Vietnam (phone codes) have their own lesson in `lesson.js`.

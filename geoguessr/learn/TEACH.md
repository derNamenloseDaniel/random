# "Teach me" for the pages with `quiz.js`

`learn/teach.js` and `.css` add the button and the lesson to every page that has `lesson` in `window.LEARN`. Load both after `quiz.js` / `quiz.css`. From coarse to fine: explain, then one part at a time, each with a short exercise ("Try it"). A missed one comes back, and only a click on the right place goes on.

`lesson` is a list of slides:

| Slide | Shows | Exercise |
| --- | --- | --- |
| `{intro:1}` | `intro` of the page, in the middle. A photo in it gets its own column | none |
| `{parts:true}` | all groups with their names on the map | click the group with this name |
| `{parts:{id:{n, t, g, h}}}` | own parts: name, text, group or groups, hue. `more:/^03/` instead of `g`: the items with such a value in their table | the same |
| `{words:[[word, pattern, text]]}` | items whose name fits the pattern | which group is it in? |
| `{g:"group"}` | one group with its items and hints. The text is `k` of the group | click the item |
| `{keys:[...]}` | these items | the same |
| `{pick:true}` or `{pick:[groups]}` | one group at a time, chosen with buttons. With `regions` in `LEARN` also one region at a time | the same |
| `{pick:[groups], split:true, ask:"name"}` | the regions of a group | click the region with this name |
| `{t, html}` | all items | click the item |
| `{end:1}` | what to do next, starts the quiz. Must be the last slide | none |

For every slide: `t` title, `html` text, `layer` (default: the first one), `ch` name of the chapter that starts here, `word` what a part is called, `task` own text for the exercise, `plain:1` no labels.

- `ways:[["42 43 44 45 46", "Paraná: from the middle to the top, then left and down."], ...]` in a group: how to walk through it, one line on the map after the other. The slide shows these lines instead of a hint per item, the exercise has two parts: in order (the lines grow with every right answer), then mixed. After each part the slide is back, with one sentence below the scores: what was missed (red ring in the list) and what to do next. The part to do next stands out, after "Mixed" a button leads to the next area or chapter. The scores are shared with the quiz, a click on one repeats that part. Both lessons use `partTag`, `partList`, `partNext` and `partSay` from `picker.js`. "In order" in the quiz follows them too. `k` is then the headline, one short sentence. Only where there really is a pattern: Mexico has none. At most two lines per area, the digits in order, plus one entry for scattered single codes: more is harder to remember than the numbers. The line goes from pale yellow to red, one color per number, every number is listed above its text in the same color, pointing at it marks its area. A line has the color of a number only above its area, elsewhere it is gray and thin: there it only passes. A third entry says where the line passes and its numbers stand, in map units, once for every part of a split code: `"370 309,102; 372 290,111 286,137"`. `~` before a point: only a bend, no number. `+`: a second start (`374 401,103 +383,120`), both join at the next code (at the last code: a second end), with `+~` points it bends on the way (346); `^`: the same, but it forks off at the first point of the code itself (229); `*`: the own label point; good when a code lies in two parts that one line would hide.
- **Both ways is the rule:** every slide that asks single places by name or number gets the second exercise by itself (top of `teach.js`; in `lesson.js` every slide with `keys` or `zones`). Not when the layer has more than 100 places (`write:true` on the layer or slide asks for it anyway), not when one part has more than 30, and not with `write:false`. A new page needs nothing; a page that gets it later belongs into `CHANGES`. `twins:true` on a number layer: an area has several numbers, those in `codes` of the data and at the start of a row in `more` count as right, too. Names: accents, small letters and one typo do not matter, other names stand in `alt` of the data (`tools/other_names.py`; `alt:false` on a layer: there they are towns, only for the search).
- `write:true` on a slide with items: a second exercise, the place is marked and its name is written (`askWrite` in `teach.js`). The slide, its stars and the points of the lesson need both. It is saved beside the first one, under the same id with `|w` at the end. A name that no item has is no mistake, a small slip counts as right (`meantBy` in `quiz.js`). "Show me" counts as missed. Tested by `tests/lesson_write_test.js`, the points of new content too. Every lesson in `CHANGES`: `tests/write_all_test.js` (`write_1` to `write_4`), it says which pages are missing there.
- `by:"flag"` or `by:"abbr"`: the exercise shows the flag or the letters instead of the usual question. `list:false`: no list of the items, the text of the slide has them.
- **New content in a lesson that people have finished already** (a new slide with an exercise, `write` on an old one) goes into `CHANGES` in `history.js`, in the same version. Then the lesson counts half until the new part is done, the notifications have a yellow line, and the profile says what is new, why, and which lessons are open.
- "Show pattern" (`patBtn` in `picker.js`) switches the lines and the words about them together, the numbers stay. In a lesson and in the list of areas it is on, and off only until another area, step or exercise. In the side panel of one open code (`map-quiz.js`) it is off at first and remembered.
- "Simple view" (`viewBtns`, `simpleView` in `picker.js`) stands next to it for the 3-digit areas: only the shades and the numbers. The pattern goes off with it, and so do the words about it. Off at first and off again with another area or step. Pointing at something never switches it on.
- In an exercise a right answer stays green until the round ends, like in the quiz, once it does not come again (`green_test.js`).
- A number in several places shows the biggest town of each place where there is room, so every part has a name to remember.
- `play:["what the learner can do now", "what comes next"]` on the slide halfway: the result of its exercise then has the big button for a real GeoGuessr round.
- Pages with a road map: on a learning step the tile at the bottom left (or R) shows the plain real map, an area and its number come when it is pointed at. The next step starts with the code map again.
- Pages with a road map: during an exercise the tile at the bottom left (or R) switches to the real map, without areas, like in the game. The choice is remembered (`lessonroad`) and does not change the map of the page. Outside of the asked zone is a miss there, because nothing shows where it ends.
- `whole:true` in a layer: its areas cover several states. Their outline is bold, the state borders inside are thin and dashed.
- Every slide with an exercise is a chapter of its own. An exercise ends with a dialog above the map (`lessonEnd` in `picker.js`, the same for both lessons): stars, what was right, then the ways on, each with a reason and a button. With mistakes "Try again" is on top, without one the next step. A break is the last, quiet choice, no text tells anybody to stop. Closing it leads back to the slide. During an exercise "Back" only ends the exercise.
- Stars are for learning, points for the quiz. 3 = no mistake, 2 = one or at most a fifth missed, 1 = done (`starsFor`). In order gives 2 at most, the third one comes with mixed. A big set in rounds has 1, from half of it on 2, all found 3. The best result stays (`stars` in `lesson` / `steps`), steps done before there were stars count, too.
- The button remembers the chapter ("Teach me (states)"). `?teach` in the address opens the lesson.
- Up to 30 items are asked in one go. More than 30 are asked in rounds of 12, what was found without a mistake is ticked off (`lesson` in the storage of the page).
- `regions:{id:{g, n, t}}` and `regionOf(key)` split large groups, see `learnable-districts-germany.html`.
- No lesson for Austria and the provinces of Canada: with 9 and 13 areas the quiz itself is the shortest way.
- Test: `node tests/run.js lessons_1 lessons_2 lessons_3`. Argentina and Vietnam (phone codes) have their own lesson in `lesson.js`.

## Colors of the steps

The bar at the top shows the result of every step: green = done without a mistake (also when it was done in the quiz), it stays green when a code of it is missed in another step or in the quiz, only an own try with mistakes takes it back; red = the last "Try it" had many mistakes, yellow = seen, but not done yet, or only one or a few mistakes (two stars), gray = not opened yet. The current step has a ring, never a color of its own. A step with mistakes says at the top what was missed last time. "Try it" has a yellow border until the step is done, then a green one. Steps that are only read turn green when one goes on. Shared code: `stepDots` and `whyBad` in `picker.js`, colors in `picker.css`.

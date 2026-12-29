# How the site looks and moves

The one guide for the look. It says what a thing should feel like and which variable or class does it. Two neighbors stay where they are:

- where things may be on a page, tap areas, layers: ["Layout" in QUIZ.md](QUIZ.md#layout)
- how texts are written: ["Rules for texts" in QUIZ.md](QUIZ.md#rules-for-texts), sounds: [`tools/SOUND.md`](tools/SOUND.md)

All values are variables at the top of [`theme.css`](theme.css). Never write a color, a `z-index`, a duration or a curve of your own. If one is missing, it is added there and here.

## The idea

A quiz is on earth: the map is calm, clear and instant. Everything between two quizzes is in space: a deep violet night, a few stars, light from two corners, things that react when touched. Show it first with light and movement, then with a sound, and write it only if that is not enough.

| | On earth (map, question, answer) | In space (start page, menus, windows, results) |
| --- | --- | --- |
| Movement | none, except to show *where* | yes, short |
| Background | flat | `--sky`, `--stars` |
| Depth | almost none | cards, rims, buttons with an edge |

## Colors

By role, not by name. The full list is the first comment of `theme.css`.

| For | Variable |
| --- | --- |
| the one main button of a view | `--go`, `--go-ink` |
| what is chosen, where I am | `--sel`, white text |
| any other button | `--plate`, `--plate-line` |
| link, focus, active line | `--accent` |
| learn, teach | `--sun`, `--sun-ink` |
| right / wrong as text, as an area | `--good` `--bad`, `--good-fill` `--bad-fill` |
| what counts: digits, points, solution | `--mark` |
| page, raised, window | `--bg`, `--panel`, `--pane` with the frame `--rim` |

Yellow, green and red always mean something, they are never decoration. Text has a contrast of 4.5 to 1 in both themes. The bar at the top and all that hangs on it is night in both.

## Letters

Nunito for everything, digits too (all equally wide). Headings, buttons and names of areas are 800 or 900 and slanted: that is the voice of a game. Sentences are 500 or 600 and upright. Never capitals only, never two sizes in one line except a number with its unit.

## Shapes and depth

- **Corners** grow with the size: 10 px a row, 14 px a button on the map, 18 px a card, 24 px a window, round for a button with a word.
- **Light comes from above.** A raised thing has a light line at the top and a shadow below, never a glow on all sides. A glow (`.m-glow`) belongs to one thing only: where I should go now.
- **A button has an edge** (`--edge-h`, 3 px): pressed, it goes down onto it (`.btn` does it by itself). What cannot be pressed has no edge.
- **Frames** are `--rim` for windows and menus, `--line` for all quiet lines.
- **Pictures in menus** (`nav.js`) are drawn by us: 48 × 48, filled areas without outlines, two or three colors of the roles above, light from above left, one idea each.
- **The menu is short** (`nav.js`): only what leads somewhere, no card longer than six rows. A way to play belongs into the choice of the quiz, what belongs to me into the profile.
- **Options are in one place**, the settings (`settings.js`, the gear in the bar): never in the side panel, in a menu or in a window of their own. A switch counts at once, there is no button to save. What cannot be changed right now stays visible, rests and says why.
- **Stars** stand still behind a page. They drift only where nobody reads: a waiting room, a countdown, a result (`.m-sky`).

## Movement

### How long, which curve

| Variable | Time | For |
| --- | --- | --- |
| `--t-tap` | 80 ms | a press, a color that changes under the finger |
| `--t-fast` | 140 ms | hover, a menu or list opens, a tooltip |
| `--t-base` | 220 ms | a card, a window, a panel, a page |
| `--t-slow` | 420 ms | a reward, a number that counts up, a bar that fills |

| Variable | Feels like | For |
| --- | --- | --- |
| `--ease-out` | arrives and rests | everything that appears or follows the hand |
| `--ease-in` | leaves | everything that goes away, one step faster than it came |
| `--ease-pop` | a little too far and back | small things to be happy about: star, medal, badge, level |

Nothing in the interface lasts longer than half a second. Only a reward may, and any key or tap ends it.

### What happens, what moves

"Floats" is a short text that rises from the place it is about and fades, made by `Float.say()` in `float.js`. It is the only helper for that. The pages do not call it themselves but `NAV.say(where, text, kind)` in `nav.js`, or `NAV.sayAll([[where, text, kind], …])` when several things happen at once: then one comes after the other. Without `float.js` on the page nothing happens. Kinds: `good` (green, something went well), `no` (red), `info`, `points` (gold). A fourth value `true` means that the page says it anyway, then it is not read aloud a second time. Several at one place take turns, and they keep away from the question, the answers, the clock and buttons as far as there is room. The text is always also somewhere else on the page: a float is never the only place that says it. A button that says "Copied" itself, or has a tooltip for it, only moves: a float keeps away from buttons and would say the same again far from it.

After a perfect round everything rises from the wheel, above its number, one after the other. After any other round nothing floats: the texts of the result stand closer there and one would be covered.

To let something move once: `NAV.move(element or list, class)`. The class goes away by itself, so drawing the same thing again is calm.

| What happens | What moves | Class or variable | Sound |
| --- | --- | --- | --- |
| **During a round:** small, quick, beside the question. Never in front of the map, the question or the answers, never something to wait for | | | |
| Right answer | the message jumps once | `.m-yes` | `right` |
| Wrong answer | the message shakes twice, 4 px | `.m-no` | `wrong` |
| Streak | its number jumps, every fifth one floats beside the score | `.m-yes`, float | `combo` |
| **After a round** | | | |
| Round finished | the rays of the wheel grow one after another | round.js | `end` |
| Points | the number counts up, "+12" floats from it | see "Numbers", float | `points` |
| Perfect round | the star turns in | `.m-gain`, float | `perfect` |
| New best time | the time jumps, "Best time" floats from it | `.m-yes`, float | `star` |
| Stars of a lesson | one after another, 170 ms apart | `.m-gain` | `star` |
| Level up, learned for good | the medal turns in, its name floats from it | `.m-gain`, float | `milestone` |
| Badge, title or frame | turns in, one at a time | `.m-gain` | `milestone` |
| **Friends** | | | |
| Message or invitation | the red number jumps in | `.m-gain` | `chat`, `invite` |
| Friends open (start page, from 1500 px) | the list comes from the right edge, its rows one after another | `.m-side`, `.m-list` | none |
| Friend comes online | the green dot jumps in once. The list does not jump | `.m-gain` | none |
| Waiting for somebody | three dots, slowly | `.m-wait` | none |
| **Everywhere** | | | |
| Pointer over it | lighter, a card 3 px up | `--t-fast` | none |
| Press | the button goes down onto its edge | `.btn`, `.m-press` | `tap`, only where nothing else sounds |
| Copied | the button says "Copied" and pops | pop | `tap` |
| Saved | "Saved" floats from the place | float | `tap` |
| Bookmark of the watch list, on | the bookmark pops, as the heart does | pop | none |
| Menu opens | grows out of its button, from 96 % | `.m-pop` | none |
| Window opens | 10 px up, out of nothing | `.m-rise` | none |
| Drawer or sheet opens | comes from its edge | `.m-side`, `.m-sheet` | none |
| Any of them closes | fades in `--t-fast` or is simply gone | `--ease-in` | none |
| List appears | one after another, 30 ms apart, the first 8 only | `.m-list` | none |
| Filter changes | what stays, stays. The new rows as above | `.m-list` | none |
| Page changes | the new page is there at once, only its cards rise | `.m-list` | `page` for lessons |
| Go here now | light that breathes, three times | `.m-glow` | none |
| Background | stars drift, 90 s for one round | `.m-sky` | music |

A movement and its sound start in the same moment. There is no sound without something to see, except the calls of a duel.

**Numbers:** the new number stands there at once for a screen reader and for everybody without movement. It counts only after a round, never while a question is open.

### What never moves

- the map while a question is open, the question, the list of answers. An answer counts with the press, not after a movement
- the header and the side panel: no part changes its place when a text, the language, a name or a state changes
- text that is being read, and whatever is under the pointer
- a menu that is used: a click works from the first frame on, also while it still opens

### Limits

1. Only `transform`, `translate`, `scale`, `rotate` and `opacity` are animated. Never a size, a place, a shadow, a `filter` or a blur, and nothing at all on the areas of a map. A change without a movement in between (the shadow of a pressed button) is fine.
2. At most one loud thing at a time: a reward waits until the last one is gone.
3. Never in the way: nothing blocks a click, nothing has to be waited for. What goes away can already be clicked through.
4. 60 frames on a weak computer. Endless movement only for one thing on a page, and it stops when it cannot be seen.
5. All of it is off with "reduce motion" of the system and with the class `still` on `body` (settings, "Display", "Animations"). One rule in `theme.css` does that for every animation and transition, also for new ones: no `!important` on an animation, and a movement made by a script asks `atRest()` or `calm` first (`motion_test.js` looks for both). Only what tells something goes on: the bar of the time rush, the wait after an emote, a text or an emote that fades. The end state is always the state without movement: nothing may be visible only because of an animation.
6. A page never appears twice: the movement belongs to opening it, not to each redraw.

All classes in `theme.css` keep to these limits. A new movement gets a name in this table first.

## Before it is done

- In both themes, German and English, at 320, 390, 900 and 1440 px, and on a phone on its side. Nothing covers anything (`tests/overlap_test.js`: every new window, bar or button gets a state).
- With the keyboard only: everything can be reached, one sees where one is, Escape goes back and the focus returns to where it came from.
- With "reduce motion": all there, all calm.
- Once with the computer slowed down (six times, developer tools): menus still open at once.

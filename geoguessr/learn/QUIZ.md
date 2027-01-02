# Click quiz pages (`learn/quiz.js`)

One page = one country + one topic, e.g. `learnable-states-usa.html`. A page has one or more **layers** (a switch in the header, e.g. IS / US; three short names fit on a phone). Every layer is a set of things to click: areas or roads. Phone code pages of Argentina and Vietnam use the older `map-quiz.js`; everything new uses this.

## Files of a page

| File | Written by |
| --- | --- |
| `learnable-<topic>-<country>.html` | by hand: texts and settings, `window.LEARN` |
| `learn/data/<key>.js` | `tools/quizlib.py`: shapes, `window.LEARN_DATA` |
| `learn/index/<key>.js` | `tools/quizlib.py`: small file for the overview, `window.LEARN_INDEX[key]` |
| `learn/tools/<country>_<topic>.py` | the script that made both; says at the top what it reads and from where |
| `learn/img/<key>/<item>.svg` | pictures, only for `ask:"image"` |

`learn/spa.js` is the first script of every page: a click inside the site shows the next page in a frame over the first one, so sound and music go on. What a page may rely on, and why it is done like this: `SPA.md`.

Own drawings and text as shapes (Indian and Japanese writing without a font on the device): `tools/asia_pictures.py`, `tools/glyphs.py`.

Check with `node tests/data_check.js <key> ...` (no browser needed).

## Page

```html
<!DOCTYPE html>
<html lang="en"><head>
<link rel="alternate" hreflang="de" href="de/learnable-<name>.html"><script src="learn/spa.js?v=1"></script><script src="learn/lang.js?v=1"></script><script src="learn/tips.js?v=1"></script><script src="learn/version.js?v=1"></script><script src="learn/sound.js?v=1"></script>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<!-- previews.js -->
<!-- /previews.js -->
<link rel="icon" href="learn/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="learn/theme.css?v=1"><link rel="stylesheet" href="learn/quiz.css?v=1">
</head><body>
<noscript>This page needs JavaScript.</noscript>
<script src="learn/catalog.js?v=1"></script><script src="learn/use.js?v=1"></script><script src="learn/related.js?v=1"></script>
<script src="learn/data/usa-states.js?v=1"></script>
<script>
window.LEARN = {
  key:"usa-states", id:"usstates",            // id = prefix of the saved progress, never change it
  country:"USA",
  views:{                                      // one for each layer: title and text of the page, of shared links and of their picture
    state:{title:"States of the USA", text:"One or two short sentences that make curious. {n} is the number of items."}
  },
  placeholder:"e.g. Texas or TX",              // search box
  search:"usa states",                         // words for the GeoGuessr map search, a layer can have its own: {id:"sign", search:"australia signs"}
  layers:[{
    id:"state", label:"States",                // label = text on the switch (hidden if there is one layer)
    unit:["state", "states"],
    ask:"name",                                // name | image | number | shield. A road layer also needs shield:"is", "us", "ec" (Ecuador), "py" (Paraguay), "zan" (South Africa N) or "zar" (South Africa R: diamond, with three digits a rectangle)
    show:"abbr",                               // written on the study map: abbr | name | key | image | shield
    groups:{ west:{n:"West", h:28, s:78, k:"Optional: one short sentence that helps to remember this group."}, ... }, // h, s = hue and saturation
    hints:{ TX:"Optional: one short sentence about this item only." }
  }],
  intro:"<p>Optional: what to know before starting.</p>", introTitle:"How to read the signs",
  formats(key, rnd) { return ["({}) 1234 5678"]; }, // only ask:"number": random numbers as seen on real signs, {} = the code, rnd(a, b) = random digit
  parse(text) { return digits; },              // only ask:"number": what a typed phone number starts with
  links:[["https://www.plonkit.net/...", "Plonk It guide: USA", "What it offers."]],
  about:"Sources with links and licenses."
};
</script>
<script src="learn/quiz.js?v=1"></script>
</body></html>
```

### Optional settings

| Setting | Where | What it does |
| --- | --- | --- |
| `shade:"digit"` | layer | Color code of the phone maps: one hue per group, the shade is the last digit of the key, 1 darkest to 9 and then 0 lightest. One line under the list of areas says so. Without it the shade is `c` of the item. |
| `altStyle:true` | page | Option "Highlight state borders" (with `stateWord:"province"`: "province borders"; key A, remembered): `base.lines` and the outer border thick, the areas only colored and without lines. Needs `base.lines` = the real province borders. In the quiz the areas keep a faint line. Goes well with `shade:"digit"`. |
| `same:[["DE","IA"], ...]` | layer, `ask:"image"` | Items with the same picture. Each of them is a right answer, and they are never asked one after the other. In a part (Europe) only those of this part count and are named (`askedOf`), a click on the other one says so and is no mistake. |
| `beside:true` | layer | With `show:"name"`: a name without room in its area stands next to it, with a thin line (`nameBeside`). A list like `beside:["40"]` does it only for these items, also with codes: tiny areas far away from the rest that are easy to miss (Kaliningrad). |
| `modes:["find", "name", "towns"]` | layer | Types of quiz. Default `["find"]`, then no choice is shown. `find`: click the item. `name`: it is marked on the map, four answers to choose from (keys 1 to 4), the wrong ones are close by or of the same group. `towns`: the question is `from` – `via` – `to`, the road has to be clicked; roads without `via` are left out. The last choice is remembered. |
| `filter:{examples:["N1", "R565", "R56x"]}` | page with roads | The search box becomes a road filter: `x` = any digit, with or without the letter, several with comma or space, over all layers. Matches are thick with their shields, the rest is faded, the panel lists them. One example should have an `x`, the help line explains it. Town names are still found. |
| `mapFilter:[{id, label, options:[{id, label, icon, items}]}]` | layer | Section "Map filter" below the search box: buttons that keep some items and fade the others. One entry = one kind of filter (`{id:"shape", label:"Shape", ...}`), more of them stand below each other. One option at a time over all kinds, a second click or Esc clears it. `icon` = inside of an SVG with `viewBox="0 0 40 40"`, `items` = keys; an item may be in several options. The button below the options, "Quiz me: Round (7)", starts a quiz with the chosen one, its set is `<filter>:<option>`, also in the address and the best times, so never change the ids. Off while a quiz runs, out of sight while an item is open. |
| `geo/<key>.js` | page, loaded before `quiz.js` | `window.LEARN_GEO` = roads, rivers and lakes, made by `tools/road_map.py` or `tools/state_roads.py`, there with `land` (neighbors), `lines` (borders), `cities` and `towns`. The page gets the switch "Road map" at the bottom left, the only button there besides zoom (key R, remembered, `?view=road`): a light map like in the game with cities, borders and names of the states. The areas can be hidden there (option "Show phone code areas") and are always hidden in the quiz. Needs `base.lines`, `base.states` and `base.cities`. Where the quiz is about the provinces themselves (`provinces-vietnam`, made by `tools/vietnam_roads.py`) the file has its own `lines` (borders of today) and `land`, and towns whose name would give the answer away are left out in the quiz. |
| `base.cities`, `base.states` | data | Quiz options "Show big cities" and "Show state names", both on at first. With small towns in `geo/<key>.js` (`tools/places.py`) the zoom decides: only the big cities while the whole country is in view, then every town that fits. A city whose name is an answer of the quiz is left out. The dot grows with the population; capitals listed in `learn/towns.js` (by the start of `key`) get a second ring. |
| `data/<key>-photos.js` | page, loaded before `quiz.js` | Real photos (`window.LEARN_PHOTOS`), made by `tools/photos_build.py` from chosen pictures with a free license. The quiz asks with them (option "Ask with real photos", on at first) and with the drawing where there is none; after a miss the drawing stands beside the photo. A layer with `mixPhotos:true` asks with photo and drawing by turns (for wide signs, where the drawings show more samples than the photos). Author and license are always shown. |
| Photo in two versions: `f`, `q` | entry in `data/<key>-photos.js` | For a picture that has the name of its area on it, like a license plate. `f` (file name ends in `-name`) is the original: panel, viewer, lesson, introduction. `q` is retouched, without any name and with a blurred number, and is also the `img` of the item: map, lists, every question and what stands there after a miss. The credit says "cropped" or "retouched". `w`, `h`: size, so that nothing jumps. One such entry per item, and the option "Ask with real photos" does not count it. `tests/data_check.js` and `look_test.js` look whether the two are mixed up. The item can keep a drawing in `draw`, for the link preview, which has no room for an author. |
| `intro`, `introTitle` | layer | The text "how to read it" for this layer only, in the side panel and in the lesson (step `{layer:"sign", intro:1}`). Without them the layer has those of the page. Needed as soon as two layers show different things. |
| `gallery:true` | layer with pictures | Below that text every picture with name, hint and credit, in the order of `hints`. Not there during a quiz: it has all the answers. |
| `size:1.6` | layer with pictures | Factor for the pictures on the map, for wide and low ones that are too small to recognize otherwise. |
| `ask:"image"` | layer | Pages with pictures get the quiz option "Show ... names on the map", off at first. |
| `thing:"plate"`, `rel:"in"` | layer, `ask:"image"` | What the picture shows, for the texts ("Click the area with this plate", "This sign is in Tamil"). Default `"sign"` and `"from"`. |
| `marks:{item:[[x, y, w, h, "what to look at"]]}` | layer with pictures | Numbered rings of the large view (`look.js`), in percent of the picture. `"item/2"` means its second picture. At most 3, texts of 5 words. A photo can have its own: `m` in `<key>-photos.js`. A page with pictures loads `look.css` and `look.js`. |
| `icons:true` | layer, `ask:"image"` | `img` is only the small picture on the map, the questions and the panel use `pics`. |
| `also:{tokyo:["kansai"]}` | layer, `ask:"image"` | Where the picture of an item is seen too, but less often. A click there is no mistake: it says so and the question stays. |
| `title="..."` | any element | Shown by `tips.js` in our own bubble on free space, never by the browser. Leave it out when the element says the same itself. Test: `tips_test.js`. |
| `scope:true` | layer | Choice "only countries with official Street View" (`sv` in the data), with a best time of its own. |
| `terr:true` | layer | Quiz option for territories (`t` in the data): they are only asked when it is on, with a best time of its own. |
| `quiet:true` | layer | The search only looks here while the layer is open. |
| `o:"20A"` | item, layer with `ask:"number"` | Its place in the order for a code that is no number: 2A in France comes after 19. |
| `also:["Mainz"]` | page | Cities that are written although a bigger one is close, as soon as the name fits. Names as in the `cities` of the map. |
| `roadCities:true` | page | Cities only on the road map. `cities:false` on a layer: never there, for example a layer that shows only islands. |
| `fit` | layer in the data (`fits` of `quizlib.write`) | The layer shows only this part of the map. |
| `modes:["two"]`, `two:[[id, name, text], ...]`, `by` | layer | One of two answers, for example left or right: `by` names the field of the data that decides, `task` is the question. |
| `green:["85", ...]` | page with `shield:"no"` | Norwegian roads with a green sign, all others are white. |
| `lv:1` to `4` | each mode in `catalog.js` | How hard it is: beginner 1 point, intermediate 3, advanced 5, pro 15. A complete lesson: 10, 20, 30 or 50 by the hardest quiz of the map (`SCHOOL`). The points of a quiz shrink again after some days without a perfect round (`LEVELS` in `history.js`). |
| `cityLabel:"..."` | layer | Name of the line with `city` in the panel. Without it "Capital", with `ask:"number"` "Main city". |

With `ask:"number"` and `show:"abbr"` the code is written as `a` (key `11`, a `"011"`): on the map, in the panel, in answers and results. In a format like `"0{} 555 1234"` the 0 is marked with the code, in `"+27 {} ..."` it is not. `parse` has to give the digits of the key for both.
`{955}` in a format is the code, too, but with other digits: another code of the same place, `parse` leads to the key. If `a` names several codes (`954/955`), the button of "Highlight" shows the key, and each of them can be typed.

| `write:true` | layer | The types `name`, `flag`, `shape` and `abbr` can also be answered in writing (`namew`, `flagw` and so on, each with its own progress). Case, accents and other names (`alt` in the data) do not matter, one wrong letter in a longer name is fine (two from nine letters on) as long as no other name is just as close. A word that is no name at all is not a mistake. |
| `modes:["flag"]` | layer | The picture `img` is the question: the flag of a country. `same` lists equal flags, both are right. `fh` in the data is the hint. |
| `always:["Wellington"]` | page, every map of one country | The first name is the capital: it is on the map at every size, outside of a quiz, before an answer and after it. It gets its place before all labels and towns, they move aside (`capital` in `layout`; `capital_test.js`). Names as in the `cities` of the map. More names come after the labels, as far as there is room. |
| `left:["New Plymouth"]` | page | Towns whose name goes to the left first, because it would lie on a border on the right. |
| `ways:{"45":"M…"}` | data, `ask:"number"` | Lines of the roads behind the numbers, made with `tools/road_routes.py` (the shortest way in the road net of Natural Earth; compare its length with a second source). After an answer the road of the question is drawn, with an open area all roads that start with its digit. A road that breaks the rule stays in `ways` but not in `roads`, so it is shown and not asked. An item for several first digits (`a:"17–19"`, key `17`): `roads` has its numbers, `formats` marks the digits of one of them, `"{18}4"`. |
| `way`, `rings` | data | `way` of a clue: the line of the road, drawn when it is pointed at, open or answered. `rings` of a layer: circles for distances, shown with groups and slides that have `rings:1`. |
| `need:4` | layer | With `clues`: so many areas have to be clicked for one question, or all if it has fewer. An area gets greener with every question it was clicked for. |
| `modes:["shape"]` | layer | The outline `d` is the question, always drawn at the same size. Four names to choose from. |
| `modes:["abbr"]` | layer | The short form `a` is the question, the place is clicked. |
| `high` (automatic) | layer with `ask:"number"` | "Highlight": an area lights up, its number is picked from the list of all numbers (`codeList` in `picker.js`) or typed. The list always shows every number of the quiz, also when only the missed ones are asked again. `map-quiz.js` has it too, and there `split`: every separate piece of an area on its own (`293#2` is the third piece of 293), offered only where at least five areas are in pieces. |
| `areas:["country", "countries"]` | layer | The items belong to an area and are not the area itself: capitals. `of` is the name of the area. A second item of the same area has `on:["ZA"]` and no outline; `role` says what it is ("parliament"). The option "Ask for one capital per country only" leaves these out. |
| `dots:true` | layer | Areas too small to see are dots of the same size until one zooms in. An item with `i` (all its islands, `[[x, y, radius], …]`, the main one first) gets a dot and a ring for each group of islands. |

`vb:[x0, y0, x1, y1]` in the data: what to show of an item when the map moves to it, for example Russia without Siberia.

## Clue pages

Layer with `clues:["province", "provinces"]`: the items are clues, seen in one or several areas. The areas are items too, with `skip`. Data: `tools/clues.py`, one line per clue: id, group, name, areas, sometimes in, how to recognize it. A click on any area that has the clue is right. `also` = seen there too, but less often: no mistake, the question stays.

After a wrong answer the picture of what was clicked stands beside the question ("Poland has this flag:"), in every quiz that asks with a picture, also in lessons: `pictureOf` and `beside` in `quiz.js`. It needs nothing in the data. A country with several clues shows the closest one: of the same group, then with the most words in common, then the one found in the fewest places. Layers with the same `thing` (easy, medium, hard) help each other, with `thing:"clue"` only the same group fits. A clue about the street name stands beside one about the street name. In maps of clues the message says it in words, too (`wrongHas`: "Peru has: Tall, black arrow on yellow."), and a country with nothing special shows its picture from the layer that has one for every country. No picture, no line. The box keeps its height. Test: `pick_test.js`, for the quiz of the day `words` in `daily_test.js`.

- Pairs (group `pair`): two clues that are each found in several areas and only together leave one. The script works out the common area and stops if it is not exactly one, counting "sometimes" as well.
- `sign:[["o", "CL-626"], ...]` instead of `img`: road signs drawn by `quiz.js`, a color (o g y b r w t v d) and a text each. The first one is the picture of the item, an open clue shows up to four.
- `src:[name, link]` is the source below an open clue, every clue needs one (`tools/clue_sources.json`). `but` = the exceptions, folded; `open:1` unfolds them, for clues that are wrong in more than about 5 % of all cases or far away. `like` = clues that look alike.
- A clue without a photo or drawing is left out and listed by the script.
- After `clues.py`, write the page texts anew if clues were added, then `mentions.py` and `parts.js`.

## Choosing a quiz

What was right at the first try is stored per item (`right`), once for "in order" and once for "mixed". "Teach me" and the quiz share it, so a group done in one is done in the other.

`learn/picker.js` builds the choice from the layer: `modes` (how), order (with `ask` `"number"`, `"shield"` or `"name"`), all, due for review, the 20 known least (more than 40 items) and every group. `k` of a group is the text at the bottom, so keep it to about 100 characters. In order: missed ones come again at the end, the round has its own best time and does not count as learned, because the order gives a lot away.

Address: `?mode=<layer>&type=<find|name|towns>&set=<group|all|due|filter:option>&start`, or `?find=<text>`. What the address bar shows: see "The address of a view".

`base.lines` lies on top of areas as a dashed white line (with more than 150 areas as a dark one), and below roads.

## Data

```js
window.LEARN_DATA = {
  fit:[x0, y0, x1, y1],                        // the country, map units; y grows to the south
  layers:{ state:{ /* fit:[...] optional: this layer shows only a part of the map */ items:{
    TX:{ n:"Texas", a:"TX", g:"west", c:0,     // name, abbreviation, group, shade 0-3 (neighbors differ)
         d:"M..Z", l:[[x, y, r], ...], b:[x0, y0, x1, y1], // outline, label points (largest part first, r = free radius), bounds
         city:["Austin", x, y],                // capital or main city, optional
         img:"img/usa-signs/TX.svg",           // relative to learn/, only for pictures
         pics:["img/.../TX2.svg"],             // more pictures of the same item: the panel shows all, each question another one
         s:"W. Tex.",                          // short name for "Show names on the map", if there is no a
         more:[["Also", "Lone Star State"]] }, // extra lines in the panel, optional, only if useful in the game
    // a road instead of an area:
    "10":{ n:"Interstate 10", g:"ew", c:0, line:"M..L..", l:[[x, y], ...], b:[...], from:"Santa Monica", to:"Jacksonville",
         via:["Phoenix", "San Antonio"] }        // towns in between, in order; needed for the type "towns". Names as in base.cities, then they are shown after the answer
  }}},
  base:{ land:"M..Z", lines:"M..", names:[["Mexico", x, y]], cities:[["Dallas", x, y, 1300]] } // all optional: neighbor land, thin border lines, names in the background, cities with population in thousands
};
```

Keys: short, unique in a layer, letters and digits only. Progress is saved as `<layer>/<key>`, for the other types of quiz as `name:<layer>/<key>` `towns:<layer>/<key>` and `high:<layer>/<key>`.

## Rules for texts

English, short and precise. Only what helps to recognize a place in the game. No text at all beats an obvious one. A hint is about its own item only. Facts have to be right: directions and neighbors are checked against the shapes, everything else has a source.

Every text also needs a line in `learn/tools/de/`, see "Languages" in the [README](../README.md).

## Names in texts

Every place named in a text can be pointed at (on a phone: tapped), and the map shows it: towns, areas, old provinces, roads, rivers, lakes, seas, mountains, neighbors. This works by itself for the table, the hint, the group, "Good to know" and "Teach me"; nothing is marked in the texts.

- `learn/mentions.js` finds the names and draws the place. `learn/places/<key>.js` (`window.LEARN_PLACES`) says where they are.
- After a text was added or changed: `node learn/tools/mention_texts.js > texts.json`, then `python learn/tools/mentions.py texts.json <work dir> <learn dir> report <key>`. It lists names it cannot find: put them into `HAND` (with the place) or `SKIP` (no place). A small page does without the big sources: put its places into `learn/tools/places_hand.py` and run that. `data_check.js` fails while the places are older than the texts.
- A name that lies outside the map stays plain text.
- `tests/mention_test.js` points at every name of a page: `node tests/run.js names_1 names_2 names_3`.
- The 3-digit maps (Argentina, Vietnam) do the same with `learn/refs.js`; only landscapes and neighbors come from `learn/places/`.

## Layout

Nothing covers anything. A part gets a place of its own; if there is no room, it becomes smaller, scrolls or is left out. The rules for map pages are at the end of `learn/picker.css` ("where things are on a map page"), for windows in the file of the window.

- **Names of places** go through `PlaceNames` in `towns.js`: with the setting "Like in GeoGuessr" a town has its English name and below it the local one. Never write a town, country or state on the map without it. Everything in the background gets the English name. What is asked, learned or told keeps the name of the page (`own`), with the local one below it if there is room. `data-n` on the text is the name of the page: read this, not `textContent`. Two places can have one name, so pass `x`. Wrong or missing names: `tools/place_names/fixes.txt`. Tests: `places_*`, any other one with `PLACES=game node run.js <suite>`.
- **Names after an answer** (the towns of the solution, `together()` in `quiz.js`) never lie on a name that is there already: first beside everything that can be seen, then at least beside the numbers and the towns. What was there before stays where it is. The state `answers` of `overlap_test.js` looks at the map after every answer, right and wrong.
- **The magnifier** after a wrong answer (`lensPlace()` in `picker.js`, for both quizzes) is placed after the names are written. It covers no town name, no dot, neither answer and not the line between them; when there is no such place it gets smaller, then it takes the one where it covers least and the name moves to another side of its dot (`dodge()`, `besideNames()`). Only the name of a country beside the map's own may be covered. The ring around the right area lies below the names. `overlap_lens_1` to `_4` look at every quiz at 320, 390 and 1366 px.
- **Nothing tells the answer before it is given**: the capital is always on the map, but not while the towns of its road are asked for; a hint never names the number that is asked for, also not one of several (31 of 31/32) or the start of it (94 for 944). `hints_test.js` reads all hints.
- **Side panel**, the same on every page: progress with the bookmark, search, the sentence, Play quiz, Play on GeoGuessr, then the parts to open in the order of their use: how to read it (`intro`), the list of areas, more of the country, about this map. Phones: progress and the two buttons first, then the search. What needs an explanation only once goes into a part to open, never between the buttons.
- **Options** are not on the page but in the settings (`settings.js`, the gear in the bar, on phones in the menu and during a round in its place). Those of a map stand as rows in `#opts` and `#qopts` at the end of the page that `quiz.js` and `map-quiz.js` build, hidden there; `settings.js` takes them into its window with everything that hangs on them. A row that does not fit the view is `hidden`, one that has to wait for the end of a round is `disabled`, the window adds the reason. What holds for every map (place names, language, movement) is written in `settings.js` itself. `Settings.open("map"|"quiz"|"sound"|"view")` opens a category.
- **Phone** (`max-width:559px`, or up to 820 px when higher than 500 px; `narrow()` in the scripts): question, map, a bar of 56 px with the buttons of the map, hint, panel, one below the other. No button lies on the map. A new button for the map goes into this bar.
- **Phone on its side** (from 560 px wide, up to 500 px high): one flat header, map on the left, panel on the right. Name of the page or button texts are left out before anything overlaps.
- **Tablet and desktop**: buttons lie in the corners of the map, and the areas are fitted between them: `things()` in `quiz.js` lists what the map keeps free. A new part on the map belongs into that list.
- **Layers** are the variables `--z-...` in `theme.css`: map, magnifier, sticky, flying, header, lesson, sheet, lobby button, window, effects, countdown. No bare number anywhere else, `data_check.js` looks for it.
- **Bars that stay** while the page scrolls take at most 35 % of the height together. While a question is open, the map keeps at least 35 %, a list to choose from at least 118 px.
- **Tap areas** are 44 px, rows of a list 40 px. `@media (pointer:coarse)` in `theme.css` gives each button an invisible edge; two of them must not reach into each other.
- **Heights of a whole screen** use `100svh` or `100dvh`, never `100vh`: the address bar of a phone covers the rest. Fixed parts at the bottom add `env(safe-area-inset-bottom)`.
- **Rows that scroll sideways** fade out at the edge, so that one sees there is more. The page itself never scrolls sideways, from 320 px on.
- **A button that stays while its list scrolls** (close, on top right) sits in a bar with a background as soon as the list has moved. Nothing is read below it.
- **Texts** may be a third longer in German. They wrap or have room, they are not cut off.

What a quiz is about is shown with icons from `chips.js`, the same everywhere: `Chips.html` for a row of chips, `Chips.line` inside a text, `Chips.read` for a link or an invitation. How you answer comes first and is the largest. A new icon goes into that file. On a narrow card the words of the special ones (in order, road map) stay in the tooltip.

`tests/overlap_test.js` checks this on every kind of page and in every state, on nine sizes and in both languages: `node tests/run.js overlap_1` to `overlap_8` and `overlap_duel` (two players on a store on this computer). The German pages have to be up to date (`node learn/tools/translate.js`). For one page and size: `node tests/overlap_test.js puppeteer-core <url of geoguessr/> <folder for pictures> argentina 390x844 de ask,wrong`. A new window, bar or button gets a state in `PARTS`. What may lie on something else is in `MAY` with its reason, smaller tap areas are in `SMALL`. The part `proof` makes overlaps on purpose and fails when the test does not see them.

## Size

`data` below 450 KB (400 districts: 700 KB). Simplify with shared borders kept together (`quizlib.simplify`).

## The sentence of a view

Every view has one sentence, `say`, at the end of `catalog.js`, German in `tools/de/ui.txt`. It stands above "Play a quiz", in the window that chooses a quiz and on the start page. First what you gain, named exactly, then a direct question with a real example that is in the quiz: "The first digit gives the region away: Where is the R639?" At most 100 letters. Name the kind of road (R, A and B, N). `data_check.js` turns red without it.

## How useful a view is for GeoGuessr
`learn/use.js` has one value and one reason for every view: 3 "Essential", 2 "Useful", 1 "Extra". It is made: `node learn/tools/use.js <use.json>` takes the values from the plan (`tools/plan/use.json`: `views` and `start`). `data_check.js` fails when a view has none, so a new view needs a value in the plan first. The reasons are texts of the site: at most 90 characters, German in `tools/de/ui.txt`.
- **One mark:** `HIST.useMark(map, view)` (history.js), nowhere else. Bars and word say the same, the color only helps. Yellow, green and red are not used, they mean something else. Without a view it shows the best view of the map, and the reason names it. Not in the window of a phone on its side (no room beside the title) and not while a party chooses (longer title).
- **The reason** comes on hover, tap, or Enter, in `#usetip`. It lies above everything and moves nothing. The mark is a button of its own: a tap on it does not open the card around it.
- **The order** comes only from these values, never from the progress. So nothing a player knows moves after a round. Same value: the order of `catalog.js`. Used in the list of a country, on the cards of a topic, under "More maps" and for "The way on". The views on one card stay from easy to hard, they build on each other.
- **For new visitors:** `CAT.start` is `"<map>/<view>"`, the first three different maps from the plan. `HIST.starts()` reads it.

## The watch list
Quizzes somebody wants to learn later ("Watch list", "Merkliste"). It is no like: a like says "I enjoy this" and belongs to a way of playing, the watch list holds a view (`france-phone/1`, as in `use.js`).
- **One place for it:** `window.Later` (later.js): `has(view)`, `toggle(view)`, `list()` (newest first), `button(view)` or `button(view, true)` with words, and the event `later` on `window` after every change, also from another tab or device. Clicks are handled there, a page only puts the button somewhere. Name, picture and address come from `catalog.js`.
- **Storage:** `learn.later` = `{view: [changed, 1 or 0]}`. What was taken off stays in there with 0, so the other devices hear of it. In `sync.js` the last click on each view counts; what is missing on one side never deletes anything, an older version of the site does not know the list.
- **The button** stands below the bar of the progress on a map page and beside the heart in the result. Both words lie on each other, so pressing it moves nothing.
- **The list** is an area of the start page above the topics (`drawLater` in overview.js), only while something is on it. From the menu ("You") it also opens empty and says how to fill it. The world map has one line for it. What is learned completely stays, with a tick, until it is taken off.

## A quiz or a result to a friend
In two taps from the window for sharing (result, quiz of the day, medal), or from the button with the link in the header: with friends it copies the link as before and opens a small window with them.
- **It is an ordinary message** with nothing but a link of this site, made and read by `window.Send` (send.js). The store knows nothing about it, limits, muting, notice and numbers are those of the chat. A page from before shows the link.
- **`&got=18.18.42`** = right, of, seconds. The quiz of the day has `?day=2026-12-28&got=25`, only the points. `HIST.share(..., got)` hands it over.
- **Nothing in it is believed.** Only an address of ours that names a view of `catalog.js` becomes a card (`sent` in chat.js), numbers that cannot be are left out, unknown settings too, and the link of the button is made anew from what was checked. Names come from the catalog, so everybody reads them in the own language.
- **What was due** or was missed often (`set=due`, `set=short`): what only one player has to repeat is sent as the whole quiz, without the result.
- **The friends to choose from** (`mail` in friends.js): online first, four and then "more". The order is settled when the window opens. One tap sends, a message that is sent cannot go out again from the same page.

## The way on

Everything on a map is learned, in every view: `seatNext` (related.js) puts a button under "Play a quiz". It leads to the first of these with something open: the same country, the same category, the same continent; in it most useful for GeoGuessr, then the nearest country, then the easiest view. Nothing open: a perfect round that is due again, in the same order. Else there is no button. The small line says why this one. It needs the number of questions of every view, `n` at the end of `catalog.js`; `data_check.js` counts them again.

## Link previews

Discord, WhatsApp and others show a title, a sentence and a picture for a shared link. `views` in `window.LEARN` holds title and text for every layer (`map-quiz.js`: for `2` and `3`). They are also the headline and the name of the browser tab.

- **New quiz, new layer, new title or another number of items:** write `views` and the German lines in `tools/de/pages.txt`, then `node learn/tools/previews.js`. It makes what is missing: the pictures in `preview/`, the tags between `<!-- previews.js -->` and `<!-- /previews.js -->`, the German pages and the pages of the views. Never edit these by hand.
- **New shapes or colors:** `node learn/tools/previews.js <page> [layer]`, for example `node learn/tools/previews.js provinces-peru`. The tool does not notice this by itself.
- It needs Chrome and `npm ci` in `tests/`. `node learn/tools/previews.js check` needs neither and writes nothing; `data_check.js` runs it too.
- Titles: at most 36 letters, what the view asks, no "Learnable". After a colon comes what makes the view different ("Bollards: easy"), the picture shows that in yellow. Texts: at most 120 letters.
- Extra in a view: `unit:"provinces and territories"` when the picture needs another word than the layer, `count:false` for no number.
- Look at every new picture, also at 400 px, the width of a phone. `LOOK`, `PICK` (which six pictures), `VIEW` (which part of the map) and `FRAMED` (white ground) are at the top of `previews.js`. Photos are never used, because a preview has no room for the author. A picture with kanji needs a computer with a Japanese font.
- Shapes come from our own data, the font is Nunito (`fonts/`, OFL). Never a logo, font or picture of GeoGuessr.

In the pictures, below a title, the map shows all its shapes, also what the quiz leaves out in the far north.

## The address of a view

The address bar follows every choice at once, without new entries for the back button. A copied address leads exactly there and has the right preview.

- **A page for every view:** `world.html` (the first one), `world-side.html`, `de/world-side.html`. GitHub Pages sends the same file for every `?mode=`, and the programs that make previews run no scripts. These pages are whole copies of the real page with their own tags and `<html data-page="learnable-world.html" data-view="side">`. `translate.js` writes them each time it runs, `data_check.js` compares them. Never edit them. They add no loading and no redirect.
- **A page for a part:** `world-side-europe.html`, `cities-world-fr.html`, with `data-set="europe"` in `<html>`. Only where `catalog.js` says so in the mode: `parts:"continents"` or `parts:"lands"` (the countries of the map). Title and text come from `part:{title, text}` of the view, with `{part}` and `{n}`. At most 48 and 125 letters, `{part}` after a colon or "in", because names of countries have no article here. The picture is that of the view, on the map of the cities one of the world. Each part makes two files of 10 to 20 KB, so no regions of single countries: they stay `?set=west`, with the title of the view.
- **The map shows the part** when an address with `set` is opened (`parted` in `quiz.js` and `map-quiz.js`), also without a page of its own. The rest steps back until the player closes it (× on the map, Esc), opens a place outside of it or goes to another view.
- **Two kinds of address:** `learnable-world.html` opens with what the player used last. Links on the site go there. The page of a view is exact: what its address does not say is the default (all, find, area map, mixed, no time limit).
- **One function:** `HIST.address(link)` in `history.js` makes the short address from a full link, for the address bar, the button "Copy link", results and challenges. A quiz page says with `openLink()` what is open, and `HIST.follow()` is called after each choice. A new choice needs both.
- **In the address:** `set` (not when the page is that of the part), `type`, `order`, `rush`, `n` (only so many questions), `view=road`, `quiz` (the choice of a quiz is open, or a quiz runs), `find` (a road filter), `sv`, `terr`, `one` (0 or 1, only when changed), `land` (country, when `set` is a part). A running quiz keeps what was started. A duel has no `quiz`, it comes back by itself.
- **A name in the middle of a sentence goes through `inText()`** (`quiz.js`): "23 is the east", "03 ist rund um Celje". Only names that are descriptions (they begin with an article, "Around", "Rund um", "Between" …) lose their capital letter, never a real place like The Hague.
- **The name of the page is `LEARN_PAGE`** (`lang.js`), never `location.pathname`. Progress, duels and friends always use the real name.
- **The first view has no name in its address.** If another layer becomes the first one, shared links change their meaning.
- `go/` holds the links that were shared before 1.56. They lead to these pages. `go/friend.html` is the link of a friend request, with a preview that says so.
- With `file://` the browser does not let a page change its name in the address, only `find` and the country stay there. `tests/address_test.js` uses a server.

## Links into a quiz

`?mode=<layer>&set=<group>` chooses the level and the part. `&quiz` opens "Choose a quiz" with it, nothing runs yet; `&start` starts at once. `&order` = in order, `&type=<type>`, `&view=road` or `&view=code` = which map. `&show=<keep,cities,…>` = the quiz options that are on, only in shared links.

Difficulty (`hardness` in `history.js`): the level of the quiz (`lv` in `catalog.js`) is the scale. Beginner 1 to 4, Intermediate to 6, Advanced to 8, Pro to 10; a normal mixed round is 2, 3, 4, 6, a small part of a Pro quiz 4. Harder: road map 2, written 2 (names 3), more than 30 or 100 questions 1 or 2, every help switched off 1, time limit up to 3; for Beginner each counts half, for Intermediate three quarters. Easier: in order 1 (Pro 2), choice of names 1. Always written with the level ("Pro 7/10"): "4/4" alone reads like four right answers.

## Against somebody

- `Duel.kit` (end of `quiz.js` and `map-quiz.js`) is what a page tells about the chosen quiz: title, tags, questions, link, start.
- Every random choice during a round uses `chance()`, never `Math.random()`. At each question it starts again from the seed of the round, so both players get the same question. New code in `ask` has to stick to that.
- `#vs=<round>` is a challenge, the whole round is in the link (`duel.js`). Its questions are counted by their place in `kit.all()` with a check number: after items were added to a map, older links say that they are too old.
- `#duel=<code>` opens the lobby of a live duel (`live.js`, `sync/worker.js`).
- A party needs no quiz: `Live.party()` opens one from every page or goes back to the one that is open, `Live.join()` asks for a code. Until a quiz is chosen its quiz is the page `learnable-party.html` (`Party.hall(q)`), so older pages and the store find their way there. `#lobby=<code>` leads within a party from page to page, `#duel=<code>` is for links that are sent.
- The lobby is a scene over the whole window (`party.css`), always at night. Nothing in it may move when somebody joins or a text changes: the chat has no height of its own on computers, on phones the row for four who watch is always there. Only what is named in `#duel.lobby>:is(...)` belongs to the layout, everything else that is put into the window (emotes, notices) floats.
- Up to six play: `st.many`, `st.all` (everybody), `st.foes` (without me), see `tune()` in `live.js`. In the round `rival.foes` has them all, and `rival` itself is the best of them or the other team (`Duel.settle`), so bars, result, badges and the shared picture work as with two. Everybody keeps the place on the discs (`places()` in `party.js`).
- Settings: one window (`.ptset`, the gear), everybody sees it, the host changes it. A new setting is one row there and one `k` of `set` in the store. It is always in the page, so `q("[data-l=…]")` finds the rows.
- What has changed (who came, who left, another quiz, way to play or host) is a line in the chat of the lobby: `events()` in `live.js`, every page compares for itself. A new kind is one `ev` there and one text in `evOf`.
- "Hide the code" (`learn.veil`) is for this device only: no tiles, no QR code. A new place with the code asks `veiled()`.
- Snowballs (`Party.toss`): the ball beside Ready is chosen, then a click on somebody throws. Another thing in every season (`BALL` in `party.js`). They fly in `.ptair`, which never takes a click.
- What a weak device can bear (`tests/load_test.js` counts it): the lobby covers the page, so nothing below it may move or keep a sky (`Party.cover`, `body.covered`). Stars and snow are pictures with one point for each CSS pixel (`Party.paint`), as a background they took more than 200 MB on a phone. Emotes wait in a line (`fly`, `flush`) and are left out when they are late, at most eight a second and twelve at once. Emotes, balls and their pieces are the same elements again and again: one that is put in or taken out makes the browser look at a hundred others because of the `:has()` rules. Who draws less than 22 pictures a second gets `body.tired`: no moving sky, still figures, five emotes.
- Figures: `Party.figure(number, look)`. Body and head are two pictures, so they breathe without being drawn again. Arms go up for "ready" and wave for an emote.
- The same page loaded again opens the lobby again, or the round goes on (`learn.room`, `in`).
- Names: `User` in `sync.js`. Everybody has a number, shown as `user#482913` until they give themselves a name. In a duel the field is only there until then (`Duel.who`, `Duel.named`), afterwards the name is changed in the profile.
- The lobby has a host, the one who opened it. Only the host chooses the quiz (`Live.pick`: the picker says "Take this quiz" and has a list of all maps), chooses how to play, locks the lobby, removes somebody (`kick`) or lets somebody who watches play (`swap`). The store checks that, the buttons only show it. The others see what the host looks at (`pick`) and move to the page of the new quiz by themselves (`#duel=<code>w` to watch, `p` for the host while choosing).
- The session stays while somebody moves through the site: closing the window puts the lobby aside, every page with `live.js` connects again (`sessionStorage` `learn.room`) and `#dpill` leads back. In a session the button "Duel" of the quiz options takes this quiz (host) or suggests it (guest). States of the others come from `where()` and are written by `doing()`.
- Emotes appear at random places in one area for each layout (`meadow()` in `live.js`), beside those that can still be seen, with the name of who sent them. A new layout needs a free area there: never the question, the answers, the clock or a button (`overlap_test.js` looks for it).
- A suggestion of a guest: sent, taken, declined or taken back is seen by everybody, as a floating text (`Float.say`) at the seat or at the button of the lobby, and as a quiet line in the log (`heardTip()` in `live.js`, `said` in the store).
- Chat: one log in the lobby, during the round, in the result and for who watches (`live.js`, `chat()`). During a round a button beside the emotes or Enter (not where Enter is for the answer: `#wr`, `#nums`) opens a card (`openDesk`), `seatDesk()` puts it below the question or over the clock and the bars, never over the question, the answers or the map. A new message is a bubble above the names, a number at the button counts what is unread, also at `#dpill` and on the next page (`learn.chat` in `sessionStorage`). `learn.bubbles` = 0: no bubbles.
- Countdown: `Round.count({ms, sub, skip, done})` covers the whole page, so nobody reads the question before the clock runs. `begin()` calls `Round.lead(Q)` before and `Round.start(Q, text)` after everything is drawn. A live duel counts for itself and cannot be skipped. Browsers driven by a test (`navigator.webdriver`) start at once unless `window.COUNT` is set.
- Watching: who has finished first watches the other one at once, and so does everybody who comes to a duel that is full (up to 20). `Live.watch()` at the end of a round begins it, `Duel.free()` ends it, "Stop watching" only pauses it. A page needs `Duel.kit.look()` (paint `Live.seen`: `{now, bad, ok, no}`, classes `wnow wbad wok wno`), `what(id)` and `spot(key)` (names), `seat()`.
- `Q.rival.see(id, wrong)` tells who watches what is asked and what was clicked instead. Emotes: `Live.faces()`, six of them, at most one in half a second.

## Achievements

`cosmetics.js` has the list (`DEFS`: id, name, group, steps, picture, texts, rewards by grade). It is no second system beside the milestones: every step is a mark in `learn.marks` (`HIST.MARKS`, `history.js`), as `<id>:<number>`, and everything is counted from what is saved anyway (`Cosmetics.counts`).

- What cannot be read from the results later is written down as a mark of its own when it happens, once per quiz: `did:rush:`, `did:tough:`, `did:duel:`, `did:win:`, `did:team:`. A whole country is `land:<code>`. Older versions leave marks they do not know alone.
- What was chosen is in `learn.likes` under `look` (`frame`, `title`, `color`, `badges`), as `[first, value, last change]`. So two devices merge it like the likes: the last choice counts. **No new key in the storage:** a device with an older version would delete it when it syncs.
- Rules for a new one: it rewards something learned, never repeating the same, no luck, no fixed time. A kind of quiz has no more steps than there are quizzes. The texts say what to do in one short line.
- A new id has to go into `LOOK` in `sync/worker.js`, otherwise others do not see it. `tests/cosmetics_test.js` compares the lists.
- After a perfect round of everything the first button names what comes next (`picker.ways`): the next view of the same map that is not learned (`nextView`, "Russia: 3 digits"), else the next map (`nextMap`). "Other quiz" stands behind it. When the lesson of that next view is not done (`Lesson.left`), "Learn: 3 digits" comes first. More than two mistakes: "Learn: 2 digits" (only while that lesson is not done), "Try again", "Retry missed". One or two mistakes: "Retry missed" first. After any mistake "Again" / "Try again" is yellow (`redo`) and the first button is not green, unless it is "Learn".
- Only after a round: `HIST.markLine()` shows one line for everything that is new, `Cosmetics.pop()` does the same on pages without a result. A page with a quiz never tells about earlier things, the start page does it once (`Collection.first`).
- To show a player: `Cosmetics.face(picture, look)`, `titleOf`, `pins`, `tint`, and in a duel `small`, `big`, `boast`, `seat`. All of them drop what they do not know, so nothing from outside gets into the page.

## Patch notes

Every publish that people can see gets an entry at the top of `NOTES` in `learn/version.js`, with the German texts in `tools/de/ui.txt`.

Names to go by (big cities, states) are on at first. They never show in focus mode, and a name that is the answer is left out.

After a group was added or renamed: `node learn/tools/parts.js`, the overview needs the names.

Scores (`<id>.right`): `mixed`, `order`, `mixed.road`, `order.road` = what was right at the first try when it was last asked. The code map and the road map have their own. Every button of "Choose a quiz" shows how much of everything behind it is right: how = all orders and maps, order = both maps, map = only the chosen order. A lesson has one score, done on the real map it counts for that one too. Once a whole list was right it stays right: after a later mistake it says "14 of 14" and "1 to repeat" beside it (`bestIn` in `history.js`). `right.top` keeps for each lost item how long the list was, so "All countries" is not complete because those in the game are. The points have their own rules.

## One map for many countries

`learnable-cities-world.html` shows one country at a time. The choice is on the map, `?set=FR` opens a country, without it the last one opens again.

- `LEARN_DATA.lands` = `{code:version of its file}`, `LEARN_DATA.land` = the chosen one. The data file has the items of all countries (`g` = the country), so the overview knows the progress of each. It loads only the chosen map, `learn/lands/<code>.js`, before the page goes on. German and English names are in the same files (`English~German`), so `translate.js` leaves them alone.
- `lands:[["Europe", [["AL", "Albania"], …]], …]` in `LEARN`: the choice. `quiz.js` keeps only the items of the chosen country (`LAND`) and hides levels it does not have. "Everything" is saved under its code instead of `all`.
- `lands:"AL AT …"` in `catalog.js`: a perfect round with all cities of one country counts, and the other maps of a country link here (`related.js`, `atlas.js`).
- `points:true` | layer: items are places, `l:[[x, y, .5]]` without `d`. They are dots of the same size at every zoom. On the road map they are hidden in the quiz and the nearest one to the click counts. `w` = name in the local script, `x` = other name; both are shown with the question. `r` = rank by population, used as a hint.
- `base.own` = outline of the country, the ground of the map.
- `learn/tools/biggest_cities.py` makes all files. The versions in `lands` change by themselves, no `?v=` to count up.
- Tests: `cities_test.js` opens every country.

Which cities: 1 to 10, 11 to 20, 21 to 40 by population, fewer in small countries. One close to a bigger one is left out. GeoNames and Wikidata together: if they differ by less than 1.7 times, Wikidata from 2017 or later, else GeoNames; if by more, the smaller one, the other often is a whole region. Corrections by hand and their sources: `learn/tools/biggest_cities.txt`. The last ones (December 2026) were put into the made files directly, not by a full build.

To build again, in `learn/tools`, with numpy and shapely 2.1 or newer (figures may then differ a little):

- `cities500.txt`: https://download.geonames.org/export/dump/cities500.zip (GeoNames, CC BY 4.0).
- Folder `ne`: Natural Earth 1:10m from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson (public domain), renamed: `ne_10m_admin_0_countries` = `countries.geojson`, `ne_10m_admin_1_states_provinces_lines` = `lines.geojson`, `ne_10m_populated_places` = `places.geojson`, `ne_10m_rivers_lake_centerlines` = `rivers.geojson`, `ne_10m_lakes` = `lakes.geojson`, `ne_10m_roads` = `roads.geojson`.

```
python biggest_cities_fetch.py cities500.txt wikidata
python biggest_cities_labels.py cities500.txt wikidata ne/places.geojson
python biggest_cities.py cities500.txt wikidata ne .. [FR,DE]
```

A list of countries at the end builds only their maps. After a change of the texts of the page: `node mention_texts.js`, and the new id of `world-cities` goes into `learn/places/world-cities.js`.

## Two maps of the USA

- Phone codes: `learn/tools/usa_phone.py` (`AREAS` holds every area with its codes, codes of one area are one answer). A number with another code of the same area is `"({469}) ..."` in `formats`. Two layers show only some of the areas, `landLayer` names the layer whose shapes are the land below them.
- License plates: `python learn/tools/usa_plates.py <us-atlas> learn` after `north_america_states.py`. All drawings, dates and the 22 states without a front plate (`REAR`) are in that file. Laws and designs change: check them once a year, and the "checked in" date in `about`.
- License plates of Australia: `python -X utf8 learn/tools/australia_plates.py <folder with the photos> learn [NSW ...]` cuts them out, straightens them and removes the names; files, authors, corners and places of the words are in that file. The photos are the 1920 px versions of the files on Wikimedia Commons, named `NSW.jpg` and so on, and are not in the repository. Data and drawings: `australia_clues.py`.

## Maps of the whole world

- `learnable-world.html` is the main one. Others, such as the road lines, have `country:"World"` in `catalog.js` and stand below "World quiz" on the overview. The name of their page ends in `-world.html`, so the German names of the countries come from the section `world` of `data.txt`.
- `sv:true` in `LEARN`: only countries in Street View at first, the whole world is an option (layer option `scope`). All others are gray, `tints[0]`. The index, and so the overview, counts only the countries in Street View.
- `by`, `two`: a question with two or three answers beside the map. The arrow keys left, right and down answer. `picture:true`: the picture of a country (`img`) is shown in its panel.
- Writing on signs: `FONTS=... python learn/tools/world_writing.py learn` after `world.py`. The tables of clues with their sources are in that file, `world_clues.py` makes the data of such a page. `together:true` in `LEARN`: the panel of a country also shows its clues from the other layers.
- License plates: `FONTS=... python learn/tools/world_plates.py learn` after `world.py`. The second layer shows a plate together with a second clue (land, script, driving side), so only one country is left.
- Endings and calling codes: `FONTS=... PSL=<public_suffix_list.dat> python learn/tools/world_codes.py learn` after `world.py`. On this page the countries show their own ending or code (`a`), and in the second layer the color of its family. In the mixed layer a clue has more than one picture (`pics`), each question takes another one.
- Bollards: `python learn/tools/world_bollards.py learn` after `world.py`. `POST` describes each post, front and back; three layers by difficulty.
- Curve arrows: `python learn/tools/world_chevrons.py learn` after `world.py`. `SIGNS` lists the types and the source of every country, `UNKNOWN` the ones without solid evidence. A type is a short code (shape, colors, border) from which the drawing, its name and the rings of the large view are made. Tests: `chevrons_test.js` for "All", `clue_test.js` for the two other layers.
- Road lines: `python learn/tools/road_lines.py learn` after `world.py`. All facts and their sources are in that file, the drawings are made by it too. `none` is the text for a country without a clue.
- Tests: `lines_test.js`, and `clue_test.js` for the special lines.

## How many questions

- The choice of a quiz has a row for it: all, up to three fixed numbers that fit (`Round.amounts`), or a number of your own, 10 at least. It is remembered for each page (`learn.some`). A part with 10 questions or fewer is always asked as a whole.
- `Round.cut(keys, seed)` draws the questions from the seed of the round, so both players of a duel get the same ones. `Q.some` is the number, 0 = all.
- Such a round has a best time of its own (`.n20` behind the key) and stands in the list of rounds, but gives no points and no perfect round (`HIST.add`). The first button after it is the whole quiz.

## A round goes on after a reload

`round.js` writes the running round into `sessionStorage` (`learn.run`) with every question and when the page goes: questions left, answers, points, streak, used hints, time, opponent. After a reload `Duel.kit.again(run)` puts it back, a live duel is joined again with what the other one did meanwhile. It is forgotten at the end, with Stop, on another page and when the page is opened by a link. A new value of `Q` that matters after a reload has to be in the list in `keep`. Tests: `resume_test.js`, live duels in `live_test.js` ("back in the round").

## Points of a round and hints

- 3 for a right answer at the first try, one less for each hint, 1 at least (`Duel.points(Q.log)`; kinds in the log: ok, hint, hint2, no, late). `sync/worker.js` counts the same way. They are for this round and for a duel, not the points of the profile.
- In a quiz nothing on the map comes or goes with an answer, except the label of the answered place. Names of towns, states and countries are written first, then every answer label gets its place in advance (`plan` in `quiz.js`, `planOf` in `map-quiz.js`), so it lies on no name and never moves in the same view. Phone codes may write the town the solution names. `tests/still_test.js` answers whole rounds on 13 maps and compares what is written before and after.
- A hint never holds the answer. `hintsFor` drops each one that names it, also a part of the country with its name in it or with only this one place. What is left on the map then is where to look: "south". `tests/hints_test.js` reads every hint of every quiz in both languages.
- A combination of two clues: after the answer each clue can be pointed at and shows its areas (`cluesOf`).

## The rounds before

`learn.runs` (`addRun` in `history.js`, the window is `past` in `round.js`) keeps for every way to play a whole quiz the last 5 rounds, the fastest one without a mistake, the fastest one with mistakes and the numbers of the first one. Only whole quizzes count, mixed and played alone: no part, nothing in order, no "Retry missed", no review, no party, no lesson. It changes no points. A page gives its part with `Round.kit`. The first round of a list also takes over what `learn.rounds` and the old best time know: only rounds with as many questions, so no part. A rush round has its own list and says `r5` in `learn.rounds`, a live duel `live`. The clock is in the result, beside "x of n learned" and in the choice of the quiz, and only there once a round is saved. The result opens the list of its round, the choice of the quiz only that of what is chosen, the side panel the one played last if there is none of what is chosen. Two devices are put together in `both` of `sync.js`.

## Quiz of the day

Ten questions a day from all quizzes, the same for everybody: five on the map of the world, five inside a country (since 2026-12-28, day 2; before that the world only). `learnable-daily.html` with `learn/daily-page.js` (before, round, result), `learn/daily.js` (days, streak, card on the start page, share text, store) and `learn/daily.css`.

- **Questions:** `node geoguessr/learn/tools/daily.js` fills up to 90 days ahead (`daily.js <days>` for another number), `build.sh` runs it on every release. `tools/daily.txt` says which question is asked on which day, `learn/daily/<date>.js` is what the page loads. **Today and tomorrow are never written again**, so a new version in the middle of a day changes nothing. After a change of the rules `daily.js again` makes every day from tomorrow on anew. Past days stay for two weeks.
- **What is asked:** views with a 2 or 3 in `tools/plan/use.json`, only countries with Street View (`sv` 2). No dialing codes, no hard bollards and poles, no rare lines. Every question has its `view` (`france-phone/1`).
- **The mix of a day** (`pickDay`, checked by `rules`): five inside a country, one question of a view, two of a kind (phone, roads, signs, regions, plates ...), one inside a country, never two of a kind in a row, easy to hard. Views with a 3 come 1.6 times as often as those with a 2. No question twice while others are left, the same question, picture, or country and kind on the world at least 14 days apart, no view inside a country on two days in a row.
- **Inside a country** (`tools/daily-places.js`): `VIEWS` lists the views and how they are asked. Settings, hints and numbers come from the page itself, in both languages. A new one is one line there, then `daily.js again` and a look at it at 320 px. Only pages with `quiz.js`. Areas too small for a finger (`SMALL`) and signs that several areas share are left out. Areas get **two capital letters** as their key, like countries: the store takes only those as an answer, so it needs no change and older pages still work with it.
- **The maps** are files of their own (`learn/daily-maps/`, 20 to 200 KB). The one of the next question is loaded while the current one is asked. `hold()` in `daily-page.js` changes the map between two questions (`swapMap` in `quiz.js`): the place that was clicked stays green for a moment, the clock stands still while a map loads, and if it does not come there is a button to try again. The answers are saved before that. Box, buttons and map keep their place. The areas of all maps share their two letters, so `swapMap` empties everything `memo()` has kept. The name of a neighbor is left out where it would touch the country, and `daily.css` has clearer colors for the neighbors.
- **Where a question comes from** stands above the clock and in the result, there as a link to that view, with the button of the watch list if `window.Later` is there. Names and addresses: `LEARN_CATALOG`.
- **After a miss** the picture of what was clicked stands beside the question (`near()`): on the world from `learn/data/world-daily-has.js`, inside a country from the map (`h`). A place name has none.
- **`daily.js check`** (also in the data check) is red with fewer than 30 days left, and when a question points at something that is gone: a release every two months is enough.
- **In `quiz.js`** everything different hangs on `C.daily` (`LEARN.daily`): every question once, a miss does not come again, at most two hints (3, 2, 1 points), nothing counts for the levels of a map, the log of the day only gets the number of answers.
- **A day** is a number, days since 1970 by the date in Berlin (`Daily.today()`), number 1 is `Daily.FIRST`. An attempt can be finished until the end of the next day and counts for its own. After that it is closed as it is.
- **Storage:** `learn.daily` (synced, the earlier attempt wins) and `learn.dailyrun` (the open attempt, only on this device).
- **Calendar:** `calendar()` and `sheet()` in `daily.js`, opened by every `[data-dcal]`: the button beside the week, the flame in the card of the start page. One month with the medal of each day, days in a row as one band, a shield where a protection was used. A click on a day shows its points. Everything comes from `learn.daily`. Every month has six lines, so nothing moves. In a low window everything stands closer, and on a phone lying on its side the month is on the left and the rest beside it.
- **Friends:** the store decides what is given out, only for days I have finished (`sync/README.md`). `Friends.daily(day, mine)` puts the list in order (points, then time), `daily-page.js` draws it, the card has one line with my place. **Both keep their room before anything has arrived**, so nothing moves when friends come late. The message "is ahead of you" stands where new messages of friends stand, without a sound and never as a window. The badges `daily` and `platinum` count what the store says (`learn.friends`, `quiz`), not `learn.daily`.
- **Test:** `node tests/run.js daily_1 daily_2 daily_3 daily_4`, with a clock that is set. 3 is about friends, 4 about the calendar and what is shown after a miss.

## One language on a page

A German page never shows English. Two locks see to that:

- **Build:** `tools/translate.js` stops at every string that is neither translated (`tools/de/ui.txt`, `pages.txt`, `data.txt`) nor known to be no text, and says which one and where. No text: its place in the code shows it (a selector, a class, a comparison), or it stands in `tools/de/not_text.txt` below its script or page. Read it before you put it there: can anybody see it? Text between tags can only be translated.
- **Browser:** `tests/language.js` is in every suite and reads all that a page shows. English on a German page is a FAIL with page and text. Names that stay: `FREE` in that file. `tests/language_test.js` clicks through the German pages in every state it can reach.

## New countries in Street View

- `.github/workflows/coverage.yml` runs `tools/coverage/check.js` every Monday: Wikipedia's list and the posts of VirtualStreets against `sv` in `data/world.js`. A finding becomes an issue with the label `coverage`. The same title is never reported twice.
- Then: check it with a second source (does Google Maps show blue lines, is there a map in GeoGuessr). True: set `sv` through `tools/world.py`, build, new version. Wrong: a line with the reason in `tools/coverage/known.json`, close the issue.
- Clues (bollards, poles, lines, plates) follow when there are good pictures.

# GeoGuessr learning maps

Static pages without a build step. They also work when opened straight from disk.

| File | What it is |
| --- | --- |
| `learnable-overview.html` | Start page: world map (default) or list, search, profile with reminders |
| `learnable-<topic>-<country>.html` | One learnable map. Only texts and settings |
| `vietnam-provinces.html` | Archived: first version, no longer linked. `learnable-provinces-vietnam.html` took over its data |
| `learn/catalog.js` | The list of categories, maps and reference pages shown on the overview |
| `learn/quiz.js`, `.css` | Shared map for everything except Argentina and Vietnam: states, districts, road signs, highways, phone codes, poles, languages. How to add one: [`learn/QUIZ.md`](learn/QUIZ.md) |
| `learn/teach.js`, `.css` | "Teach me", the guided lesson on the pages with `quiz.js`. How to write one: [`learn/TEACH.md`](learn/TEACH.md) |
| `learn/map-quiz.js`, `.css` | Shared map of the detailed phone code pages (Argentina, Vietnam): study view, border guide, road map, quiz, progress |
| `learn/picker.js`, `.css` | "Quiz me" on every map: how (find, name, towns), mixed or in order, and which part. Opens beside the map, which shows what a choice contains. Nothing starts before the button at the bottom. Both engines hand over what they can do in their call of `quizPicker` |
| `learn/duel.js`, `live.js`, `duel.css` | Playing against somebody: a challenge by link without a server, and live duels on two devices with a lobby (store: `../sync/`) |
| `learn/daily.js`, `daily-page.js`, `daily.css`, `learnable-daily.html`, `learn/daily/` | The quiz of the day: days, streak and the card on the start page; the page itself; the questions, one file for each day, made by `learn/tools/daily.js` (`/daily`, `daily.html` is made by `previews.js`). See `learn/QUIZ.md`
| `learn/party.js`, `.css`, `learnable-party.html` | The party: the page to open one or to join by code (short address `/party`, `party.html` is made by `previews.js`), and how the lobby of `live.js` looks: sky, planet, figures on discs |
| `learn/sound.js` | Sounds, made in code, and the music: the table `TRACKS` for the files in `learn/music/` (with the credits), `CHOICE` and `FIRST` for what plays where. A file is loaded when it is needed: `Sound.play("right")`, `Sound.mood("quiz")`. Listens to the page from outside (wraps `answer`, `finish`, `Round.ask`, `lessonEnd` ..., watches the lobby and the lesson). Only the countdown (`round.js`) and the lobby (`live.js`) call it themselves. How it should sound and why: `learn/tools/SOUND.md`. All of it to listen to: `learn/tools/sounds.html`, linked nowhere. Options (`Sound.html()`): quiz options, profile, the speaker on the map and in a lesson, key M. Saved in `learn.sound`, on this device only |
| `learn/related.js` | "More about <country>" on every map: jumps to its other maps. Comes from `catalog.js` |
| `learn/overview.js`, `.css` | Progress, the list and the search of the start page. Its buttons: Review (something is due), Continue (the next part that is not all right yet, from `learn/parts.js`), Again (all perfect), Explore (never tried: only opens the map). They open "Choose a quiz", the clock starts with the button there |
| `learn/atlas.js`, `learn/atlas-data.js` | The start page as a world map: a country belongs to every map with its `iso` in `catalog.js`, its color is the progress of all of them, a click lists them at its name. Outlines made by `tools/atlas.py` |
| `learn/profile.js`, `learn/avatars.js` | Profile at the top right: pointing at it lists reminders (the number counts only these), a click opens statistics, perfect scores, last rounds and the pictures to choose from. Own drawings |
| `learn/history.js`, `.css` | Finished rounds on every map: `learn.sets` (last perfect round, when to ask again: after 1, 3, 7, 16, 35, 90 days), `learn.rounds` (the last 40), `learn.week` (points gained per week, for the ranking among friends), the sentence after a round, and the pictures to share (drawn in the browser). A break takes nothing away: a streak of days is only a badge once it is reached |
| `learn/cosmetics.js`, `.css` | Achievements and what they give (badge, frame, title, name color, emote), all drawings, and how a player looks to others. See "Achievements" in `learn/QUIZ.md` |
| `learn/float.js`, `float.css` | Floating texts for every page: `Float.say(where, text, kind)` with `good`, `no`, `info` or `points`. A short text rises from an element and fades. Several at one place take turns, none covers questions, answers or buttons if there is room, with reduced motion they only fade |
| `learn/emoji.js` | Emojis in the chat of a live duel: the list with names in both languages, `Emoji.attach(input)` for shortcodes and the list above a field, flags as pictures from `learn/img/world`. Loaded when somebody goes into the chat |
| `learn/collection.js` | The window "Collection": everything there is, how to get it, the choice with a preview, and the part of it in the profile |
| `learn/friends.js`, `.css` | Friends: add by link, QR code or number, the weekly ranking in the profile, the card of a friend, challenges, invitations into a lobby and the notice about them on every page. Needs the store, see `sync/README.md`. |
| `learn/chat.js` | Messages between friends: the window with the list and one conversation. Loaded by `friends.js` when it is opened; the unread numbers, the button in the header of the maps and the notice are over there. `field()` is the only place that knows the input, with the emojis of `emoji.js`. Test: `node tests/run.js chat`. |
| `learn/use.js` | How useful each view is for GeoGuessr, and why. Made from the plan: `node learn/tools/use.js <use.json>`, see "How useful a view is" in [`learn/QUIZ.md`](learn/QUIZ.md) |
| `learn/parts.js` | Names of the quiz parts for the overview. Made from the pages: `node learn/tools/parts.js` after a group was added or renamed |
| | One switch on the map: code map (theory) or road map (practice, key R). Everything else is in "Map options" in the side panel; "Quiz options" shows where a quiz is chosen and while it runs. The digits to look at are always yellow. Focus mode (option, key F) leaves only areas and codes, without highlight or zoom window; the border tour, the lesson and the road map ignore it |
| | Highlight province borders (option, key A): thick province borders, code areas only as colors |
| `learn/refs.js` | 3-digit maps: places and codes named in the texts, lit up on the map |
| `learn/mentions.js`, `learn/places/<key>.js` | The same for all other maps. Made by `learn/tools/mentions.py`, see "Names in texts" in `learn/QUIZ.md` |
| `learn/chips.js` | All icons for what a quiz asks and how you answer, and the chips made of them. Loaded after `catalog.js` on every map |
| `learn/nav.js`, `learn/nav.css` | The menu, the same on every page: a bar on the wide start page, one button everywhere else, a sheet on phones. All rows are in `GROUPS` at the top, each leads to something that exists. Pages load it in the head, after `sound.js`; a new kind of page only needs the two lines and a `header` |
| `learn/tray.js`, `learn/tray.css` | The friends on the right of the start page from 1500 px on: a slim bar with pictures, opens to the list, can be pinned. Draws only what `friends.js` knows (`Friends.kit`) |
| [`learn/STYLE.md`](learn/STYLE.md) | How the site looks and moves: colors, shapes, movement with its times and classes, what never moves |
| `learn/theme.css`, `learn/fonts/` | Colors, letters (Nunito, OFL), buttons and layers for all pages, light and dark. Its first comment names the variables: use these, never a color or `z-index` of your own. Where things may be on a page: "Layout" in [`learn/QUIZ.md`](learn/QUIZ.md) |
| `world.html`, `world-side.html`, `world-side-europe.html`, ... | A copy of the real page for every view and for some parts, so that its address has its own title and picture. Made by `learn/tools/translate.js`, never edited. `go/`: older shared links. See "The address of a view" in [`learn/QUIZ.md`](learn/QUIZ.md) |
| `learn/preview/` | Pictures for shared links. Made by `node learn/tools/previews.js` from `views` in the pages, see "Link previews" in [`learn/QUIZ.md`](learn/QUIZ.md) |
| `learn/data/<key>.js` | Region outlines, codes and towns |
| `learn/geo/<key>.js` | The road map: roads, rivers, lakes. For Argentina and Vietnam also what each border follows |
| `learn/lands/<CC>.js` | The maps of `learnable-cities-world.html`, one file for each country (9 to 90 KB), loaded when the country is chosen. See "One map for many countries" in `learn/QUIZ.md` |
| `learn/index/<key>.js` | Small file for the overview: silhouette and searchable names |
| `learn/img/<key>/` | Pictures: road signs, and own drawings of poles, plates and writing |
| `notes/` | Own notes (German): short rules to learn first, explanation and source below |
| `learn/tools/` | Python scripts that made the files above (shapely, scipy). `borders.py` comes last for a new or changed map: it adds the borders between the neighbors |

## Add a map with `quiz.js`

See [`learn/QUIZ.md`](learn/QUIZ.md). Then add it to `maps` in `learn/catalog.js` and to a suite in `tests/run.js`, and run `node learn/tools/previews.js` for its link preview. `node tests/data_check.js` checks data, pages and catalog in a second, without a browser.

## Add a country with border tour and lesson (`map-quiz.js`)

1. Create `data/`, `geo/` and `index/` files with the same shape as the existing ones.
2. Copy a `learnable-phone-codes-*.html` and change `window.LEARN`: `views` (title and text for `2` and `3`, see "Link previews" in `learn/QUIZ.md`), families (color, name, `ways` = how to walk through the area by the 3rd digit, `[["341 342", "Up the river"], ...]`, only where that helps: each line is a row in the panel, drawn on the map in changing colors and practiced first in the lesson, at most three lines per area: neighbors get a line, an area far from the others stands alone (`["227", "On its own."]`), no line is mostly gray, see `learn/TEACH.md`; every code of the area is in one of them), number formats, links, `search` (words for the GeoGuessr map search) and `read` (parts of an example number), `lead` and `intro` (text around it), `anchors` (one or two big cities per 2-digit area), `marks` (one to five cities per 2-digit area that are easy to find on the game map, most important first), `short` (shorter names for tight spots), `near` (neighbor countries on the road map). `lesson` holds the slides of "Teach me" (types of slides: top of `learn/lesson.js`; without it there is no button). `id` is the prefix of the saved progress and must never change later.
3. Add an entry to `maps` in `learn/catalog.js`.
4. `node learn/tools/previews.js` makes the link preview.

The scripts read downloaded source files from a work folder; each one says at the top what it needs. Order for Argentina: `argentina_1_towns.py`, `argentina_2_regions.py`, `argentina_shapes.sh` (mapshaper: `s2.json`, `s3.json`, `s4.json`, `c2.json`), `argentina_3_data.py`, `geography.py`, `population.py`, `provinces.py` (province shapes for the hints), `places.py` (small towns). For Vietnam: `vietnam_phone.py`, `geography.py`, `population.py`, `places.py`.

`state_roads.py` makes the road maps of the pages about states, provinces, districts and cantons. Two pages of one country share a file: `usa-states` (also highway signs), `canada-provinces` (also highway signs), `germany-states` (also districts). No road map on purpose: highways (the roads are the question), poles and languages (their regions are only known roughly, so there is no exact border to find).

`vietnam_old_codes.py` writes the data of `learnable-phone-codes-vietnam-old.html`, the codes from before 2017. Two versions that are two pages link to each other in the switch at the top: `other:{label, short, page, title}` in `window.LEARN`.

`vietnam_roads.py` makes the road map of the provinces of Vietnam from the one of its phone codes. The page has two sets, "Since 2025" (34) and "Before 2025" (63, still on most signs), as two layers with their own quiz, scores and lesson.

`places.py` adds the small towns of a road map (`LEARN_GEO.towns`, also for Brazil, Mexico and South Africa after `road_map.py`). Each has a reach, the distance to the next more important place: it is written as soon as that is wide enough on the screen, so empty regions show villages early. While the whole country is in view only the big cities are written.

**Argentina, are the areas right?** `extra_towns.json` in the work folder holds what other listings of area codes add (about 1,100 towns) and which towns at least two independent ones agree on. A detached piece with such a town stays a part of its own; before, small ones went to the neighbor. A hamlet far from every other place of its code is a namesake and left out. `node tests/codes_check.js` checks 730 towns and all 300 codes, no browser needed.

The lesson has one slide `about` (how 3 digits work, with an example area) before the slide `zones`. Whoever went past it once starts at the areas, so explanations belong there and not above the practice. Pointing at a code in a text does exactly what pointing at its area does (`same_test.js`), and the town a solution names is always written on the map (`told_test.js`).

An area whose codes lie too scattered for lines (29: ten codes in 21 pieces) has `steps` in `families`: `{t, clean:1, html, tip}` shows only the shades, `{t, keys, rows, tip}` a few codes at a time, `tip` is the "Picture it" line with borders and big cities. `halves:[["North", "291 292"], ["South", "296 297"]]` adds a practice for each half next to "All"; a half asks every separate piece once and does not count for the score. Test: `steps_test.js`.

`fourth` says what the 4th digit tells for a split or large code: `348:[["2 3", "The north: Reconquista, Vera"], ["", "Any other digit: Escobar"]]`. Codes in `apart` have pieces hundreds of kilometers apart, their lines are always visible; the others open with "What the 4th digit tells you" and stay the way they were left. `node tests/fourth_check.js` compares every line with the towns: each code once, north is north. `weight` changes which town stands for a code (Zárate, not Escobar). Every area with at least two codes has its place in `zones`. On a phone a lesson map writes only the towns that have room, the big cities always.

Without anything chosen the side panel lists the 2-digit areas. A click opens the same section as in the lesson (`zoneInfo`, `list2d` in `map-quiz.js`; test `area_test.js`). All labels stay visible, `tie` in `picker.js` draws the line from the open one to the section. Another click on the label leaves the area again, a click on the title only folds the section.

`plain:1` in `families` is for an area where a line would say nothing (33: two neighbors): the words stay, without the line and its switch. "Show 4-digit codes" is one setting for the map, the lesson and the map options. A 4-digit code lights up its part of the map, in the text and on the map alike (`draw4`; test `four_test.js`).

`hints` holds one short sentence per 3-digit code, about that code only; `ways` in `families` explains the whole family and sits in its own section, open until the user closes it. Hint texts need no markup: `refs.js` finds cities, provinces, codes, rivers and roads by name. Write `[Santa Fe]` where the province is meant and a city has the same name. A place that is not in the data goes into `places`, another spelling into `alias`. The test `refs` checks that everything named is on the map.

## Languages

The pages in `geoguessr/` are English. `geoguessr/de/` holds the same pages in German. Nothing in there is written by hand: `node learn/tools/translate.js` makes it from the English pages and the texts in `learn/tools/de/`. Run it after every change to a page, a script or data, after the `?v=` numbers are raised.

- `ui.txt` texts of the scripts, `pages.txt` texts of the pages, `data.txt` names and clues in `learn/data/`. One line English, one line `= German` (only `=` when it stays the same). `## states-usa` starts texts for one page.
- `code.js` holds what is more than a text: nouns with article and plural, other forms of place names, exact places in the scripts.
- It lists every text without a translation and every translation that is no longer used. `tests/data_check.js` fails until the list is empty and the files are up to date. `tests/lang_test.js` looks for English words on the German pages and checks that every place in a text is still found.
- `learn/lang.js` is the flag at the top right. The choice is kept in `learn.lang`, the progress is shared by all languages.
- Another language: a folder `learn/tools/<id>/` with the same four files and one line with a flag in `learn/lang.js`.

## Add a new category

Add it to `categories` in `learn/catalog.js` and give at least one map that `cat`. The category bar appears from two categories on, the continent filter from nine maps on. A map with another kind of quiz can have its own page. To show progress on the overview it saves `<store>.levels` (code → 0 to 5, learned from 3) and `<store>.seen` (code → time) in localStorage.

Every push to `main` is published by `.github/workflows/pages.yml`.

`.github/workflows/tests.yml` runs the browser tests in `tests/` on every push, in groups on GitHub machines. Start it by hand with `live` to test the published pages. Locally: `cd tests`, `npm ci`, then `node run.js cities` (any suite name, see `run.js`). `tests/browser.js` picks a browser without windows, so nothing shows up in Alt+Tab. `overlap_test.js` looks for parts that cover each other: every new window, bar or button needs a state in it.

After changing a shared file, raise `?v=` in the pages so browsers load the new version.

## Address of the site

- `window.SITE` in `learn/lang.js` is the only place for it. Pages use `SITE.at`, tools and tests `learn/tools/site.js`. The move to an own domain is prepared, not switched on: `MOVE.md`.
- `imprint.html` and `privacy.html` have placeholders on purpose. The real name and address never go into this repository. If a page or the store keeps something new, `privacy.html` has to say so.
- `sources.html` is made by `learn/tools/sources.js` from the `about` texts, the photo lists and the credits. Never edit it by hand.

## Sources

- World: outlines from Natural Earth, capitals from Wikidata, flags from flagcdn.com (public domain). Borders as the United Nations see them; 193 members, Kosovo, Palestine, Taiwan and the Vatican.
- Biggest cities: `learn/tools/biggest_cities.py`, the choice of the cities in `biggest_cities_pick.py`, corrections by hand in `biggest_cities.txt`. Places: GeoNames. Population: GeoNames and Wikidata. If they differ by less than 1.7 times, Wikidata counts from 2017 on, otherwise the smaller one: one of them often is the whole region. A city close to a bigger one is left out. Names in the local script: Wikidata. Borders, roads, rivers, lakes: Natural Earth.
- First digit of road numbers (Ireland, UK, Poland, Finland, Thailand): `learn/tools/road_numbers.py`, areas by `digit_zones.py`. Roads: OpenStreetMap. Borders: geoBoundaries.
- Phone codes of Turkey, Thailand, Germany, France and Italy: `learn/tools/phone_codes.py`. Places with their codes: Wikidata. Borders: geoBoundaries.
- Road letters of Malaysia: `learn/tools/malaysia_roads.py`. Letters: guide NTJ 36/2020 of the Public Works Department (JKR), the same in the OpenStreetMap wiki. Numbers of real roads: Wikipedia. Borders, towns and roads: Natural Earth. Borneo is drawn smaller and closer. Left out: Sabah (the lists differ), Kuala Lumpur, Putrajaya and Labuan (no state roads with signs).
- Pole letters of Taiwan: `learn/tools/taiwan_poles.py`. Grid of the power company: OSGeo, jidanni.org, Liberty Times and three open programs that read the plates. The blocks are calculated. The numbers on the plates are calculated for real towns, none is copied. Coast, towns and roads: Natural Earth. Kinmen (Z) and Matsu (S) are only named.
- Phone codes of South Korea: `learn/tools/south_korea_phone.py`. Codes and Korean names: Wikipedia, all 17 compared with libphonenumber. Borders, towns and roads: Natural Earth. Not on the map: towns next to a big city that have its code (Gwacheon, Gwangmyeong, Bucheon, Gyeongsan).
- Phone codes of Spain: `learn/tools/spain_phone.py` after `spain.py`. Codes: Wikipedia, all 50 provinces compared with libphonenumber; the second codes with 8: numbering guide of the ministry.
- Phone codes of Czechia: `learn/tools/czechia_phone.py`. Codes: Wikipedia and libphonenumber, checked with 965 real numbers in Wikidata. Regions, rivers and roads: Natural Earth. Towns: Wikidata.
- Phone codes of Slovakia: `learn/tools/slovakia_phone.py`. Codes: Slovak Wikipedia and libphonenumber. The areas are not official: each place has the code of the nearest of 2,900 towns and villages in Wikidata. Borders, rivers and roads: Natural Earth. Towns: Wikidata.
- T roads of Ukraine: `learn/tools/ukraine_roads.py`. Rule and list of the roads: Ukrainian and English Wikipedia. Towns on them: Wikidata. Borders, rivers and roads: Natural Earth, with Crimea as a part of Ukraine. The roads are drawn from town to town.
- Phone codes of Guatemala: `learn/tools/guatemala_phone.py`. First digit: numbering plan of SIT and Wikipedia. The next digits are our own find, counted with 122 real landlines (Contraloría, IGSS, other offices, hospitals, hotels). Borders, rivers and roads: Natural Earth. Towns: GeoNames.
- Phone codes of Panama: `learn/tools/panama_phone.py`. First digit: Wikipedia. Provinces: tables of ASEP, counted with 77 real landlines. Borders, rivers and roads: Natural Earth. Towns: GeoNames.
- Road numbers of Costa Rica: `learn/tools/costa_rica_roads.py`. List with provinces: Spanish Wikipedia, the first digit is our own find and right for all 184 roads. Towns on the main roads: English Wikipedia. Towns: GeoNames and Wikidata. Borders and a part of the roads: Natural Earth, the rest from town to town.
- Road numbers of Puerto Rico: `learn/tools/puerto_rico_roads.py`. Rule: English Wikipedia. Town of each road: Wikidata and the same list. Borders of the towns: US Census (us-atlas). Cities: GeoNames.
- Phone codes of Uruguay: `learn/tools/uruguay_phone.py`. Digits: Wikipedia and libphonenumber, checked with 285 real numbers in Wikidata. The suburbs of Montevideo are drawn after the same numbers. Borders, rivers and roads: Natural Earth. Towns: Wikidata and GeoNames.
- Phone codes of Bolivia: `learn/tools/bolivia_phone.py`. Zones: Bolivia's letter to the ITU and Wikipedia. The digits of the departments are our own find, counted with 112 real landlines (Wikidata, tax office, courts). Borders, rivers and roads: Natural Earth. Towns: Wikidata and GeoNames.
- PY roads of Paraguay: `learn/tools/paraguay_roads.py`. List and towns on each road: Spanish and English Wikipedia. Towns: Wikidata. Borders and a part of the roads: Natural Earth, the rest from town to town.
- Phone codes of Colombia: `learn/tools/colombia_phone.py`. Zones: the regulator CRC, Wikipedia and libphonenumber, checked with 37 real numbers in Wikidata. Borders, rivers and roads: Natural Earth. Towns: Wikidata.
- E roads of Ecuador: `learn/tools/ecuador_roads.py`. Rule and towns on each road: Spanish and English Wikipedia. Towns: Wikidata. Borders and most of the roads: Natural Earth, the rest from town to town. The first digit of the side roads is our own find.
- Phone codes of Sweden: `learn/tools/sweden_phone.py`. Codes and towns: Wikipedia, all 264 compared with libphonenumber. The areas are not official: each place has the digit of the nearest town with a code, compared by eye with a free map in Wikimedia Commons. Borders, lakes, towns and roads: Natural Earth.
- Postal codes of Kenya: `learn/tools/kenya_postal.py`. Post offices: GeoNames (CC BY 4.0), 521 of 523 codes have the same name in two other lists. The areas are not official: each place has the digits of the nearest post office in its county (OCHA, from the package kenya-regions, MIT). No phone codes: signs there have mobile numbers, and two lists do not agree about 66 and 67.
- Road numbers and phone codes of Botswana and Namibia, phone codes of Eswatini: `learn/tools/africa_south.py`. Codes: the plan of the ITU on Wikipedia, the same in libphonenumber. The rules of the road numbers are counted over every road of the lists on Wikipedia, no source states them: Botswana 44 of 44, Namibia 36 of 40 (without C22, C27, C37 and C40). The areas are not official: each place has the code of the nearest town or the digit of the nearest road.
- Phone and address codes of Ghana: `learn/tools/west_africa.py ghana`. Codes: Wikipedia, the same in libphonenumber. Letters: Wikipedia, the districts of all ten main towns also in the package ghana-regions-districts-cities-gps (MIT). Both follow the ten regions from before 2019, which Natural Earth still has.
- States of Nigeria: `learn/tools/west_africa.py nigeria`. Borders: geoBoundaries (CC BY 4.0). Taxi colors: only what two sources name or show, see `TAXI`. They are text. Free photos exist on Commons for Abuja, Ilorin, Ibadan and Abeokuta, not yet for the others.
- Phone codes of Romania: `learn/tools/romania_phone.py`. Codes: Wikipedia, all 41 compared with libphonenumber. Borders, towns and roads: Natural Earth.
- Phone codes of Serbia: `learn/tools/serbia_phone.py`. Codes and their municipalities: Wikipedia in English and Serbian, compared with libphonenumber. Borders, towns and roads: Natural Earth, seats of the municipalities: GeoNames.
- Phone codes of Slovenia: `learn/tools/slovenia_phone.py`. Codes: Wikipedia, compared with libphonenumber. Areas: the codes on the pages of the municipalities, compared with the postal codes. Borders, towns and roads: Natural Earth.
- Phone codes of Bosnia and Herzegovina: `learn/tools/bosnia_phone.py`. Codes and their municipalities: Wikipedia in English and Serbian, compared with libphonenumber. Areas in Republika Srpska: nearest town of a code. Borders, towns and roads: Natural Earth and GeoNames.
- Phone codes of Montenegro: `learn/tools/montenegro_phone.py`. Codes and their municipalities: Wikipedia in English and Serbian, compared with libphonenumber. Borders, towns and roads: Natural Earth.
- Phone codes of North Macedonia: `learn/tools/macedonia_phone.py`. Codes and their municipalities: Wikipedia in English, Macedonian and Serbian, compared with libphonenumber. Borders, towns and roads: Natural Earth.
- Phone codes of Lithuania: `learn/tools/lithuania_phone.py`. Codes with their towns: Wikipedia, compared with libphonenumber and with 98 phone numbers in Wikidata. Areas: nearest town of a code. Borders, towns and roads: Natural Earth and GeoNames.
- Phone codes of Greece: `learn/tools/greece_phone.py`. Codes and towns: Wikipedia, 240 of 243 also in libphonenumber. The areas are not official: each place has the digits of the nearest town with a code (GeoNames), a small island as a whole. Borders and roads: Natural Earth.
- Phone codes of Portugal: `learn/tools/portugal_phone.py`. Codes and towns: Wikipedia in English and Portuguese, all also in libphonenumber. The areas are not official: each place has the digits of the nearest town with a code (GeoNames), the suburbs of Lisbon and Porto are set by hand. The Azores and Madeira are drawn smaller and next to the mainland (`put()`). Borders and roads: Natural Earth.
- Phone codes of Croatia: `learn/tools/croatia_phone.py`. Codes: Wikipedia, all also in libphonenumber. The county borders of Natural Earth are wrong in places (Knin, Plitvice, Pag, Našice), so each place has the county of the nearest town or village (GeoNames). Coast and roads: Natural Earth.
- Road numbers of Denmark: `learn/tools/denmark_roads.py`. The first digits were counted over all roads in the list of Wikipedia (da), lengths and courses from its articles (CC BY-SA 4.0). Towns: GeoNames. Coast and road map: Natural Earth. The line between the south and the north of Jutland is not official.
- Phone codes of Kazakhstan: `learn/tools/kazakhstan_phone.py`. Codes: Wikipedia, all also in libphonenumber. Areas: the provinces of Natural Earth as they were until 2022; three of them have two codes, divided by the nearest town. Towns: GeoNames.
- Phone codes of Laos: `learn/tools/laos_phone.py`. Codes: Wikipedia, compared with the numbers of airports, offices of the provinces and a hotel. Areas: the provinces of Natural Earth, Xaisomboun is not among them. Towns: GeoNames.
- Phone codes of Bhutan: `learn/tools/bhutan_phone.py`. Codes: Wikipedia and libphonenumber. Areas: the districts of Natural Earth, Chhukha split by the nearest town. Towns: GeoNames.
- Phone codes of Nepal: `learn/tools/nepal_phone.py`. Codes: Wikipedia, compared with the lists of Prokerala and Top Nepali. Areas: the 14 old zones of Natural Earth, two or three zones share a digit. Towns: GeoNames.
- Phone codes of Bangladesh: `learn/tools/bangladesh_phone.py`. Codes: Wikipedia and libphonenumber, only those that are the same in both. Areas: the divisions of Natural Earth, divided by the nearest district town, so the lines are estimated. Towns: GeoNames.
- Phone codes of Sri Lanka: `learn/tools/srilanka_phone.py`. Codes: Wikipedia and libphonenumber, Kilinochchi and Mullaitivu: numbers of the district offices. Areas: the districts of Natural Earth, seven with two or three codes split by the nearest town. Towns: GeoNames.
- Road numbers of Cambodia: `learn/tools/cambodia_roads.py`. Roads: Wikipedia in English and Khmer, and reports about road works. Roads drawn through their towns along Natural Earth, areas: own work, the digit of most roads around. Towns: GeoNames.
- Phone codes of Kyrgyzstan: `learn/tools/kyrgyzstan_phone.py`. Codes: Wikipedia, town by town the same in libphonenumber. Areas: the provinces of Natural Earth, Bishkek together with Chüy. Towns: GeoNames.
- Phone codes of Georgia: `learn/tools/georgia_phone.py`. Codes: Wikipedia, town by town the same in libphonenumber. Areas: every place has the code of the nearest town (places of the towns: Wikidata). Towns of the road map: GeoNames.
- Road numbers of Israel: `learn/tools/israel_roads.py`. The rule is from Wikipedia (CC BY-SA 4.0), counted again over the roads with a place in Wikidata (CC0) or in the list of Wikipedia. Lines: the road net of Natural Earth, checked against the length in the list. Towns: GeoNames. The areas are no official borders.
- Phone codes of Jordan: `learn/tools/jordan_phone.py`. Codes: Wikipedia and libphonenumber. Areas: the governorates of Natural Earth, put together. Towns: GeoNames.
- Phone codes of Lebanon: `learn/tools/lebanon_phone.py`. Codes: Wikipedia and libphonenumber. Areas: the governorates of Natural Earth, around Beirut divided by the nearest town. Towns: GeoNames.
- Phone codes of Oman: `learn/tools/oman_phone.py`. Codes: Wikipedia and libphonenumber. Areas: the governorates of Natural Earth, put together. Towns: GeoNames.
- Phone codes of the United Arab Emirates: `learn/tools/emirates_phone.py`. Codes: Wikipedia and libphonenumber. Areas: the emirates of Natural Earth, Abu Dhabi divided by the nearest town. Towns: GeoNames.
- Phone codes of Cyprus: `learn/tools/cyprus_phone.py`. Codes: Wikipedia and the UNHCR. Areas: the districts of Natural Earth, without the north. Towns: GeoNames.
- Road numbers of the Netherlands: `learn/tools/netherlands_roads.py`. Blocks: Wikipedia, up to N399 also in the wiki of OpenStreetMap, from N401 on in its forum. Borders, lake, towns and roads: Natural Earth. The course of single roads is not drawn.
- Road numbers of Belgium: `learn/tools/belgium_roads.py`. Digits: Wikipedia in Dutch and French, compared with roads in the list of the federal police. Borders, towns and roads: Natural Earth. The course of single roads is not drawn.
- Road numbers of Hungary: `learn/tools/hungary_roads.py`. Rule: decree 65/2006 and the lists of main roads on Wikipedia, checked with 634 roads. Sectors: cut along the main roads, which are drawn through their towns (Wikipedia, GeoNames). Borders and roads: Natural Earth.
- Road numbers of Estonia: `learn/tools/estonia_roads.py`. Roads with their places: Estonian Wikipedia, coordinates: Wikidata and GeoNames. Blocks of the counties: own work, checked with all roads from 12 to 84. Borders and roads: Natural Earth.
- Road numbers of Latvia: `learn/tools/latvia_roads.py`. Roads with their places: Latvian Wikipedia, coordinates: Wikipedia and GeoNames. Regions of the numbers: own work, checked with the roads from P1 to P131. Borders and roads: Natural Earth.
- Road numbers of Bulgaria: `learn/tools/bulgaria_roads.py`. Rule and roads: Wikipedia in Bulgarian, the rule checked with 411 roads. Places: Bulgaria-geocoding. Areas: what most roads around a place have, no official borders. Borders, towns and roads: Natural Earth.
- Road letters of Chile: `learn/tools/chile_roads.py`. Letters and rules: Wikipedia in Spanish and the decree of 1969 (Ley Chile). Numbers of real roads: Wikipedia and the Ministry of Public Works. Provinces: Biblioteca del Congreso Nacional de Chile, from the npm package react-chile-map. Neighbors, towns and roads: Natural Earth. The country is drawn in three parts with different scales. The course of single roads is not drawn.
- Internet endings and calling codes: `learn/tools/world_codes.py` after `world.py`. Endings: Public Suffix List and Wikipedia. Codes: Wikipedia, compared with libphonenumber. Not in Street View mode, but in the whole world: territories with their own ending or code.
- Japan: `learn/tools/japan.py`. Borders and towns: National Land Numerical Information of MLIT, simplified. Area codes for every town: list of the Ministry of Internal Affairs and Communications. Largest cities: GeoNames. Roads: OpenStreetMap.
- France: `learn/tools/france_departments.py`. Departments: geoBoundaries (IGN Admin Express 2022, Licence Ouverte 2.0), the regions are put together from them. Postal codes for the questions: La Poste (Licence Ouverte 2.0). Numbers and capitals: Wikipedia, checked against the postal codes. Towns: GeoNames. Roads: OpenStreetMap. The layer "number" copies the shapes of "department" in the page. The keys of Corsica are 201 and 202, the first digits of its postal codes, shown as 2A and 2B.
- Peru: `learn/tools/peru.py`. Provinces: geoBoundaries (IGN and OCHA, 2020), the departments are put together from them. Capitals: Wikipedia, positions: GeoNames. Phone codes: Wikipedia. Letters of the regional roads: OpenStreetMap Wiki. Roads: OpenStreetMap.
- Spain: `learn/tools/spain.py` makes both maps. Provinces: Instituto Nacional de Estadística (2018), the Canaries as an inset. Road signs are drawn from the field `sign: [[color, text], ...]` (colors o g y b r w t v d), with numbers of real roads from OpenStreetMap; what the letters mean: Wikipedia and OpenStreetMap, linked on every sign. Phone codes: Wikipedia. The page copies the provinces for the layers `n` and `c` from `p` to save space.
- Philippines: provinces from geoBoundaries (NAMRIA, PSA, OCHA), brought up to date in `learn/tools/philippines_regions.py` (Maguindanao split in 2022, Negros Island Region 2024, Sulu in Region IX since 2025). Phone codes: Wikipedia. Roads: OpenStreetMap.
- Indonesia: provinces and kabupaten from OpenStreetMap. Regional clues of Indonesia and India: guides of the GeoGuessr community, checked against photos on Wikimedia Commons and KartaView; every photo names its author and license.
- Argentina: area codes from ENACOM, town codes from a public list, coordinates and province borders from Georef Argentina. Borders are estimated from about 2,900 towns.
- Vietnam: the 63 area codes follow the provinces from before July 2025, outlines from geoBoundaries, put together from the districts (`learn/tools/vietnam_outlines.py`).
- Road map: roads and Vietnamese towns © OpenStreetMap contributors (ODbL), rivers, lakes and countries from Natural Earth.
- City sizes: GeoNames (CC BY 4.0) and Natural Earth, added by `learn/tools/population.py`. They decide which cities show at which zoom and how big the dot is. Capitals of states and provinces get a second ring; the list is in `learn/towns.js`.

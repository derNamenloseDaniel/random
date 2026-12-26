# Task for the session that goes on here

The quiz is built. Check and finish it:
1. Merge `origin/main` if it has moved on.
2. Do the open steps below: try the change of the country while a quiz is chosen in a live duel with two browsers, and compare every population that was set from memory with a named source.
3. Look at everything on phone (390, 320) and desktop, English and German, fix anything cramped.
4. Run the suites that touch it, then the whole `Tests` workflow on this branch, fix what this branch causes.

Rules for all branches: English and German (`tools/release/README.md` on `main`), 0 German problems. Commit and push to this branch after every finished step, never to `main`; no merge into `main`, no pull request. Generated German files, the version note and `?v=` numbers stay out of the commits, they come at the merge; propose the note line (EN and DE) in the report. No personal data, this repository is public. Compare failing suites with the latest run of `main`. Answer the owner in German, short. At the end remove this file and report: what changed, test results, what is open.

---

# Handover: quiz "Biggest cities of each country"

Branch `feat/biggest-cities`. Remove this file at the end. No pull request, never push to `main` from here: the main session integrates and publishes.

## Goal
Town names on direction signs are among the most common clues in GeoGuessr. The quiz `geoguessr/learnable-cities-world.html` asks where the largest cities of a country are: name to place and place to name. Wishes: short exact texts, an uncluttered interface, handled like the other quizzes, a real photo in the introduction, fast on phones.

## State
The quiz is finished. `main` 1.51 (9e50ac7) is merged. 93 countries, 2148 cities.

## Decisions
- One page for all countries, the country is chosen on the map. Only its file `learn/lands/<CC>.js` is loaded (8 to 88 KB). How it works: `learn/QUIZ.md`, "One map for many countries".
- Levels: number 1 to 10, 11 to 20, 21 to 40. 40 cities for 24 large countries, 10 for 18 small ones, 20 for 50, Eswatini 8.
- Not included: Singapore, Monaco, Andorra, San Marino, Liechtenstein, Malta, Qatar, Palestine, Sao Tome.
- A city close to a bigger one is left out (San Jose near San Francisco). The introduction says so.
- Names as on local signs; for countries with another script the English or German name with the local script below.
- Points belong to the level, not to every country. A perfect round with all cities of one country counts.
- Population: GeoNames and Wikidata. Differ by less than 1.7 times: Wikidata if from 2017 or later, else GeoNames. Differ by more: the smaller one, the other often is a whole region. Corrections by hand: `learn/tools/biggest_cities.txt`.
- Crimea is part of Ukraine, as the United Nations see it.
- No data of the existing country maps is reused: all countries come from one script in one style.

## Done
Page, data, maps, lesson, photo with credit, German texts (`translate.js`: 0 problems), links in `related.js`, `atlas.js` and the search, README, QUIZ.md, new test `tests/cities_test.js`, suites `biggest quiz_cities lessons_cities` in `tests/run.js` and the group `cities` in `tests.yml`.

## Open, step by step
1. Run the full tests on GitHub: the workflow starts by itself only for `main` and pull requests, so start it by hand (`workflow_dispatch`) on this branch. The check that `de/` is up to date can only pass after step 4.
2. Try the change of the country while a quiz for a live duel is chosen, with two browsers: `#land select` in `quiz.js` calls `Live.map(to)`. Written against `live.js` of 1.51, never run.
3. Optional: check the figures set by hand against a source (`name=123` in `biggest_cities.txt`, in thousands). About 15 come from memory: Dhaka, Mumbai, Bengaluru, Hyderabad, Tokyo, Manila, Taipei, Mendoza, La Plata, Kumasi, St. Pölten, Wels, Diyarbakir, Denizli, Sanliurfa. Then build again.
4. When publishing (main session): run `node geoguessr/learn/tools/translate.js` and commit `de/`; count up `?v=` of the changed shared files (`quiz.js`, `quiz.css`, `teach.js`, `history.js`, `related.js`, `city-tips.js`, `catalog.js`, `overview.js`, `atlas.js`, `parts.js`); add the version and patch note. `learn/lands/*.js` need no number, their version is a hash in `learn/data/world-cities.js`.
5. Remove this file.

## Data sources
Nothing of this is needed unless the maps are built again. All of it can be downloaded again; figures may then differ a little from the committed ones.

| Input | Source, license | How |
| --- | --- | --- |
| `cities500.txt` | GeoNames, CC BY 4.0 | https://download.geonames.org/export/dump/cities500.zip |
| Natural Earth 1:10m, as geojson | public domain | https://github.com/nvkelso/natural-earth-vector/tree/master/geojson , file names below |
| Population and names | Wikidata, CC0 | `biggest_cities_fetch.py`, then `biggest_cities_labels.py` (slow because of the request limit) |
| Photo `learn/img/cities-sign.webp` | Jeff Attaway, CC BY 2.0, cropped | https://commons.wikimedia.org/wiki/File:Beograd_in_25.jpg |

Natural Earth files, renamed: `ne_10m_admin_0_countries` = `countries.geojson`, `ne_10m_admin_1_states_provinces_lines` = `lines.geojson`, `ne_10m_populated_places` = `places.geojson`, `ne_10m_rivers_lake_centerlines` = `rivers.geojson`, `ne_10m_lakes` = `lakes.geojson`, `ne_10m_roads` = `roads.geojson`.

Build, in `geoguessr/learn/tools`, with Python, numpy and shapely 2.1 or newer (`coverage_simplify`); takes over a minute with 4 processes, a list like `FR,DE` at the end builds only these:

```
python biggest_cities_fetch.py cities500.txt wikidata
python biggest_cities_labels.py cities500.txt wikidata ne/places.geojson
python biggest_cities.py cities500.txt wikidata ne .. [FR,DE]
```

After a change of the texts of the page: `node mention_texts.js`, and put the new id of `world-cities` into `learn/places/world-cities.js` (`mentions.py` does it, too). `translate.js` and `data_check.js` need the package `acorn` (`npm ci` in `tests`).

## Checked
Locally, after the merge of 1.51: `data_check.js` (all maps), `cities_test.js` (every country on desktop and phone: cities inside the country, no name on another one, country choice, links, points, road map, German names), `quiz_test.js` for all three levels (with the USA), `lessons_test.js` and `mention_test.js` for the page, `lang_test.js world`, `atlas_test.js`, `over_test.js`. Before the merge also `world_test.js`, `history_test.js pages`, `hover_test.js`, `write_test.js`, `quiz_test.js` for the phone codes of Italy, `lessons_test.js` for Spain and the world. Pictures looked at: 12 countries, 1366 and 390 wide, English and German, light and dark.

## Not checked
- The full test run, and the live duel (steps 1 and 2).
- The figures from step 3. Figures of different countries differ in year and in what counts as the city; "About this map" says so.
- About 60 names in local script were added by hand (`name@script` in `biggest_cities.txt`). About a dozen are not confirmed by GeoNames: most of those for Laos and Cambodia, Wakayama, Ras al-Khaimah, Samail, Naogaon.
- `biggest_cities_fetch.py` and `biggest_cities_labels.py` were put into the repository for this handover. Their arguments were tidied up and they were not run again since.

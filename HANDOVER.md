# Task for the session that goes on here

The map is built. Check and finish it:
1. Merge `origin/main` if it has moved on.
2. Look at the whole German page and lesson on phone (390, 320) and desktop, fix wording and anything cramped.
3. Check facts that came from general knowledge (landscape hints such as "many castles", how often postal codes can be read in Street View) against sources, drop or correct what cannot be confirmed.
4. Run the suites named below, then the whole `Tests` workflow on this branch, fix what this branch causes.
5. A real photo with a free license in the introduction, if slow, single requests find one.

Rules for all branches: English and German (`tools/release/README.md` on `main`), 0 German problems. Commit and push to this branch after every finished step, never to `main`; no merge into `main`, no pull request. Generated German files, the version note and `?v=` numbers stay out of the commits, they come at the merge; propose the note line (EN and DE) in the report. No personal data, this repository is public. Compare failing suites with the latest run of `main`. Answer the owner in German, short. At the end remove this file and report: what changed, test results, what is open.

---

# Handover: Learnable Departments France

Remove this file before the branch is merged.

## Goal
A new learnable map for GeoGuessr players: the 13 regions and 96 departments of France, by name and by number, with lesson, quiz, road map and search. Same handling as all other maps, very short exact texts, English source and German translation.

## State
The map is finished. One commit on top of main `9e50ac7` (v1.51), plus this file. What is left are the steps of a release.

## Open, step by step
1. If `main` has moved on: rebase or merge. Conflicts are likely in `learn/catalog.js`, `learn/parts.js` and `learn/tools/de/*.txt`: keep both sides, then run `node geoguessr/learn/tools/parts.js`.
2. Follow `tools/release/README.md`: German build, patch note and version, `tools/release/build.sh` (raises `?v=` of changed files). The branch leaves these out on purpose:
   - `geoguessr/de/` is not built. Until then `tests/data_check.js` reports German files that are out of date, and the German phone code page of France asks for a town file that was renamed.
   - No entry in `learn/version.js`.
   - `?v=` is not raised for the changed shared files `learn/quiz.js`, `learn/catalog.js`, `learn/parts.js` and `learn/places/france-phone.js`.
3. Run the suites `quiz_france lessons_france names_2 names_3 german_2 german_4 high again towntips`, best on GitHub Actions.
4. Look at the German page once more: lesson steps and side panel (only the intro and one department on a phone were looked at in German).
5. Delete `HANDOVER.md`.

Optional: a photo of a postal code on a shop or van with a free license for the intro. None was found; Wikimedia Commons answers fast searches with 429.

## Decisions
- Keys of the items are the numbers. Corsica has the keys `201` and `202` (first digits of its postal codes), shown as 2A and 2B, so the quiz can ask with real postal codes.
- The data file stores the shapes once, in the layer `department`. The page copies them to `number`.
- Middle step for the numbers: map filter "First digit". The numbers follow the alphabet, not the map.
- Overseas departments are only a remark in "About this map".
- Number plates are called a weak clue (owners choose the number freely), D roads no clue (every department counts its own).
- `alt` of a department lists its towns from 4000 people on, only for the search.
- The projection is the one of the phone code map, so both share `learn/cities/departments-france.js` (before: `phone-codes-france.js`; no town was lost).
- Names in texts: "Loire" and "Rhône" are the rivers, except where they are the name of the department (`learn/tools/mentions.py`).

## Changes to shared files
- `learn/quiz.js`, `inList`: when all codes have the same length, the buttons of Highlight are sorted by number, not by group.
- `learn/quiz.js`, `wordOf`: an item can have `o`, its place in the order (2A comes after 19). Described in `learn/QUIZ.md`.
- `tests/quiz_test.js`, `mapFilter`: opens the layer that has the filter; checks for picture signs only where the layer shows pictures.
- `tests/lang_test.js`: "Isère" counts as a name.
- `learn/tools/state_roads.py`: `CLOSE` lets towns stand near a bigger one, for this map only. "Marne-la-Vallée" is spelled right.

## Data sources
Only needed to build the data again. The results are in the repository.

| Input | Source | License |
|---|---|---|
| Departments (`ADM2`) | <https://www.geoboundaries.org/api/current/gbOpen/FRA/ADM2/>, field `gjDownloadURL` | Licence Ouverte 2.0 (IGN Admin Express 2022) |
| Postal codes (`POSTAL`) | <https://data.laposte.fr/data-fair/api/v1/datasets/laposte-hexasmal/raw>, described at <https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux> | Licence Ouverte 2.0 |
| Towns (`GEONAMES`) | <https://download.geonames.org/export/dump/cities500.zip> | CC BY 4.0 |
| Neighbors, rivers, lakes, seas, mountains | Natural Earth 1:10m, <https://www.naturalearthdata.com>; file names at the top of `state_roads.py` and `mentions.py` | public domain |
| Roads | Overpass API, <https://overpass-api.de/api/interpreter>: ways in France with `highway=motorway` or `trunk` and a `ref`, `out tags geom` | ODbL |
| Population, phone codes | Wikidata, files described at the top of `city_facts.py` | CC0 |
| Numbers, capitals, regions | <https://en.wikipedia.org/wiki/Departments_of_France>, typed into the script | CC BY-SA |
| Photo in the intro | <https://commons.wikimedia.org/wiki/File:Nettancourt_D994_Panneau_Bienvenue_en_Meuse.jpg>, Djampa | CC BY-SA 4.0 |

Facts in the texts: <https://www.plonkit.net/france> (where the number is seen), <https://www.service-public.fr/particuliers/vosdroits/F20319> (plates).

Order of the scripts in `geoguessr/learn/tools/`, each explains its arguments at the top: `france_departments.py` (needs mapshaper), `borders.py`, `state_roads.py`, `mention_texts.js` with `mentions.py`, `parts.js`, `town_names.js` with `city_facts.py` (limit it to `departments-france,phone-codes-france`), `translate.js`. After a change of texts only: `mention_texts.js` with `mentions.py`, then `translate.js`.

## Checked, all green on this base
- `data_check.js` with the German files built, `translate.js` with 0 problems.
- `quiz_test.js` for all three layers, with map filter, desktop and phone.
- `lessons_test.js` for both France pages, 1440 and 390 px wide.
- `mention_test.js` and `lang_test.js` for both France pages, `high_test.js`, `again_test.js`, `city_test.js`.
- By script: every capital lies in its department and has the right number in GeoNames; the postal codes fit the numbers except for 24 municipalities; every town in a hint lies in its department or is meant as a neighbor.
- Pictures in English at 1366 and 390 px: three layers, quiz, Highlight, map filter, road map, search, main lesson steps.

## Not checked
- All other suites, and the whole set on GitHub Actions.
- How often postal codes can be read in official Street View coverage. The page relies on Plonk It for that.
- Words in hints that are not towns (landscapes, "many castles", "hardly any people") were written from general knowledge.

## Known limits
- In the full view 75, 92, 93 and 94 have no room for their number. They show it when zoomed in, in the lesson and with the map filter.

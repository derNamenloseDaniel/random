# Handover: link previews for the learnable maps

State on 2026-12-26 (branch now at 1.51, remove this file before the merge): only reading and design are done. **No file in the repo is changed, nothing is committed.** Branch `feat/link-previews` exists locally and is identical to 44db8ee (v1.50). In the cloud: make the branch fresh from `origin/main`, after 1.51 is in.

## Goal
Repo derNamenloseDaniel/random, folder `geoguessr/`, live at https://dernamenlosedaniel.github.io/random/geoguessr/ (German under `de/`). Links shared in Discord, WhatsApp, Slack, X must look inviting.
1. A preview image for every quiz page, EN and DE, plus overview and patch notes: 1200x630, JPG or PNG (no WebP), aim under 120 KB, real map with real colors or the real pictures of the quiz, large short title, little text, readable at 400 px wide. Made by a script in `learn/tools/`, one command for a new quiz, documented in QUIZ.md / README.md.
2. Tags on every page: title, description, og:title, og:description, og:type, og:site_name, og:locale, og:url, og:image (absolute) with width, height, alt, and twitter:card=summary_large_image. Texts: short, concrete, motivating, what the player gets in GeoGuessr; no hype, no invented numbers. American English and natural German ("du"), descriptions up to about 110 characters.
3. The title names the shared view. The header title (h1) fits the view shown, and nothing in the header moves when the view is switched.

User's words: "preview images für jedes quiz, bessere motivierende texte, überschrift sollte die gesharedte view beinhalten".

**Peru, German:** "Regionen", with "Departamentos" once in brackets, e.g. title "Regionen von Peru", text "... Regionen (Departamentos) ...". English stays "departments". The German strings already on the page (pages.txt, ui.txt, data.txt) are changed by the coordinator in 1.51: take them from origin/main, write only the new title and description strings.

## Limits given for this task
- German is generated: strings go into `learn/tools/de/*.txt`, then `node learn/tools/translate.js`. Nothing in `geoguessr/de/` by hand.
- Another branch restyles the whole site: no css restyling, no change to `learn/live.js`, `learn/duel.css`, `learn/picker.js`, `sync/worker.js`; in `duel.js` only the line that builds the link.
- No note in `version.js`, no `?v=` bumps (coordinator does both). `vietnam-provinces.html` stays untouched (archived).
- No GeoGuessr logo, fonts, pictures, nor anything that looks like an official product.
- Commits end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Push and PR are up to the coordinator. No personal data, generic user agent.
- The user's PC is overloaded: rendering and tests run in the cloud, not there.

## Facts found
- 52 quiz pages, 100 views (`modes` in `learn/catalog.js`), so 48 views are not the first one of their page. The script at the end lists them all with their counts.
- A page opens with `?mode=`, else the view opened last in this browser, else the first one (`setLayer([...])` near the end of quiz.js; line 62 of map-quiz.js). A new visitor gets the first view, so the page's own tags name that one.
- Shared links come from two places: `HIST.share(cv, text, url)` in history.js (`SITE + url`) and `Duel.send` in duel.js (`${root}${o.link}#vs=...`). A round's link is `linkTo(...)` = `learnable-x.html?mode=..&set=..&view=..&quiz`. Both always point to the English pages; `lang.js` then moves the visitor to their language and keeps query and hash.
- `linkTo` is also `Duel.kit.link()` for live duels, and `sync/worker.js` accepts only pages like `learnable-*.html`. So do not change `linkTo` itself, convert the link only where it is shared.
- The link of a live duel is `learnable-overview.html#duel=<code>` (live.js, not to be changed): it shows the preview of the overview, in English.
- `C.title` is used in the h1 of quiz.js (line 22) and map-quiz.js (line 8) and in the tags of the result (quiz.js line 872). `tests/data_check.js` wants `<title>` equal to `C.title`; `tests/quiz_test.js` line 66 compares the text of the h1 with `C.title`. Both need an update.
- translate.js deletes every file in `de/` that it did not make, and lists missing and unused translations.
- The restyle branch changes in shared files: colors and font in the drawing part of history.js, one line near 130 in quiz.js, journey.js, lang.js, all css. It brings Nunito (OFL) as `learn/fonts/nunito-*.woff2` with `OFL.txt`. If it is not merged yet, add byte-identical copies at the same paths, then git merges them without a conflict.

## Design chosen, not built
**Texts, one source.** In each quiz page a block `views:{department:{title:"Departments of Peru", text:"..."}, province:{...}}` in `window.LEARN` (map-quiz pages: keys 2 and 3). `{n}` in a text is filled by the tool with the number of asked items (without `skip`), so numbers come from the data. German through pages.txt as usual. `C.title` can go, or stay equal to the first view. Overview and patch notes keep `<title>` and description as their source. Keep titles under about 32 characters: at 390 px, and with four or more view buttons, the h1 has little room.

**Tool `learn/tools/previews.js`.** Without arguments it makes missing or outdated images, writes the tags into the English pages, runs translate.js and writes the share pages. With page names it makes their images again. `check` works without a browser and is called by `tests/data_check.js`. It exports the function that builds the tags, and translate.js calls it for the German pages (absolute URLs, `de_DE`, German image). Take the generated tag lines out before translate.js looks for texts. A small list of hashes (title, count, template) says which image is outdated. Images: `learn/preview/<en|de>/<name>-<view>.jpg`, with a hash of the file as `?v=` in og:image, because platforms can cache images for long.

**Per-view links.** Small static pages `geoguessr/go/<name>-<view>.html` and `geoguessr/go/de/...`, only for views that are not the first. Own tags, og:url = the share page itself (as far as I know Facebook reads the address in og:url again, not tested), then `location.replace` to the real page with query and hash kept, `mode` added if it is missing. No meta refresh, a crawler might follow it; a plain link in the body instead. Add one function in history.js that turns `learnable-x.html?mode=..` into the right address (first view: the page itself; other views: `go/`; in the language of the sender, `document.documentElement.lang`), used by `HIST.share` and by the link line in duel.js. Old links keep working.

**Not possible.** GitHub Pages serves the same HTML for every query and preview crawlers do not run JavaScript, so `?mode=` never changes a preview. The address bar keeps the page's address: a copied address previews, and for a new visitor opens, the first view. An address opened with `?mode=province` keeps that query, so copied from there it opens provinces but previews the first view. Putting a share address into the bar with `replaceState` was rejected: live.js and round.js read the page name from `location.pathname`. A "Copy link" button for the open view would solve it; that is a question for the user.

**Header.** Put the titles of all views into the h1 on top of each other in one grid cell, the others `visibility:hidden` and `aria-hidden`. The h1 is then always as large as the longest title and nothing moves. Inline style, no css file. Switch it in `setLayer` / `setMode`, together with `document.title`. Tests read `innerText`, not `textContent`.

**Images.** Open the real page headless with `?mode=<view>&view=code` and dark color scheme, and read shapes and colors with the page's own functions (quiz.js: `KS`, `I[k].d / line / l / img / pics`, `tint(k)`, `B.land`, `VIEW`; map-quiz.js: `REG`, `D`). Draw them in an own HTML template and take the screenshot as JPEG with puppeteer, so no image library is needed. By kind:
- `ask:"number"`: map with large digits at the label points `l`
- `ask:"name"`: colored map
- `ask:"shield"`: roads with a few shields
- `ask:"image"`: 4 to 8 real pictures or signs large, map faint behind (a default choice by group, with a list for exceptions; Spain's signs come from `sign`, not `img`)

Tall countries: map at the right, text at the left. Wide ones: map below the title. Look: gradient #211a4c to #171235 with a soft glow, title Nunito 900 italic in a white gradient (#fff to #d5d5f3), accents #97e851, #ffc628, #a685ff; a pill with the count and unit ("25 departments"), small "Learnable maps" / "Lernkarten".

**Linux.** `tests/browser.js` finds chrome-headless-shell in `~/.cache/puppeteer` (install command at its top); if there is none it falls back to a Windows path, so set `CHROME` then. `CHROME_ARGS="--no-sandbox"` may be needed in a container. Use puppeteer-core from `tests/node_modules` (`npm ci` in `tests/`), relative paths, and only the bundled font, so the images are the same everywhere.

## Checked and not checked
Only the code was read, and pages and data were counted with a small Node script. No browser was started, no image made, no test run. None of the 100 titles and descriptions is written yet, in either language.

## Open, in order
1. Branch from origin/main with 1.51. Write `views` for all 52 pages and the German strings.
2. h1 and document.title per view, tags of the result, the link function in history.js, the line in duel.js.
3. previews.js, the call in translate.js, `go/` pages, images, docs in QUIZ.md and README.md.
4. Tests: data_check (tags, files, size 1200x630, up to date) and a small suite in `tests/run.js`, also listed in `.github/workflows/tests.yml` (data_check fails otherwise): redirects keep query and hash (a `#vs=` link opens the challenge), no console errors, the header does not move at 390 and 1366 px. Update quiz_test and data_check for the titles.
5. Look at all images, also at 400 px. Then the contact sheet (`tmp/previews/sheet.png`) and two or three mock previews as Discord shows them.
6. Report in at most 25 lines, with the patch note line.

## Patch note (proposal, for when it is built)
- EN: Shared links now show a picture of the map and name the view you shared.
- DE: Geteilte Links zeigen jetzt ein Bild der Karte und nennen die Ansicht, die du geteilt hast.

## Script that lists all views with their counts
`node dump.js <path to geoguessr>`

```js
const fs = require("fs"), path = require("path"), vm = require("vm"), G = process.argv[2];
const world = () => { const b = {window:{}}; b.window.window = b.window; return vm.createContext(b); }, run = (f, b) => vm.runInContext(fs.readFileSync(path.join(G, f), "utf8"), b);
const box = world(); run("learn/catalog.js", box);
for (const m of box.window.LEARN_CATALOG.maps) {
  const t = fs.readFileSync(path.join(G, m.page), "utf8"), b = world();
  for (const x of t.matchAll(/src="(learn\/data\/[a-z-]+\.js)/g)) { run(x[1], b); vm.runInContext("var LEARN_DATA = window.LEARN_DATA", b); }
  vm.runInContext([...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]).join("\n"), b);
  const C = b.window.LEARN, D = b.window.LEARN_DATA; console.log(`${m.page} | ${C.title}`);
  for (const o of m.modes) {
    const l = C.layers?.find(l => l.id === o.id), items = l ? D.layers[l.id].items : o.id == 2 ? D.r2 : D.r3, asked = Object.values(items).filter(v => !v.skip);
    console.log(`    ${o.id}: "${o.label}" ${l ? `ask=${l.ask} show=${l.show} unit=${l.unit}` : ""} asked=${asked.length} street view=${asked.filter(v => v.sv === 2).length} pictures=${asked.filter(v => v.img).length}`);
  }
}
```

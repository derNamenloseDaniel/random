// Checks clues.json, the simplest clue for each country, and writes the table: node tools/plan/clues_check.js [--write]
// Fails if a country is missing, a second country fits a clue and is not explained, a picture is gone, a list differs from our data, a source was only seen in a search result, or "sure" has fewer than two sites that were opened.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..", ".."), bad = [], no = (w, t) => bad.push(`${w}: ${t}`), cache = {};
const page = f => cache[f] ||= (() => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(root, "geoguessr", "learn", "data", f), "utf8"), w); return w.LEARN_DATA; })();
const d = JSON.parse(fs.readFileSync(path.join(__dirname, "clues.json"), "utf8")), land = page("world.js").layers.country.items, need = Object.keys(land).filter(k => land[k].sv === 2), all = d.countries, host = u => { try { return new URL(u).hostname.split(".").slice(-2).join("."); } catch { return ""; } };
const item = (id, file) => { const [, l, i] = id.split("/"); return page(file).layers[l]?.items[i]; }, same = (a, b) => [...a].sort().join() === [...b].sort().join(), texts = {}, free = {};
{ const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(root, "geoguessr", "learn", "data", "world-clues-photos.js"), "utf8"), w); for (const l of Object.values(w.LEARN_PHOTOS)) for (const v of Object.values(l)) for (const x of v) if (x.by && /^(CC BY(-SA)? \d|CC0|Public domain)/.test(x.lic) && /^https:/.test(x.url)) free[x.f] = 1; }
for (const k of need) if (!all[k]) no(k, `${land[k].n} is missing`);
for (const [id, s] of Object.entries(d.signs)) { for (const k of s.on) if (!need.includes(k)) no(id, `${k} is not on the list`); if (s.data) { const x = item(id, s.data); if (!x) no(id, `not in ${s.data}`); else if (!same(s.on, [...x.on, ...(x.also || [])].filter(k => need.includes(k)))) no(id, `other countries than in ${s.data}`); } }
for (const [k, c] of Object.entries(all)) {
  if (!need.includes(k)) { no(k, "is not a country with official Street View"); continue; } if (c.name !== land[k].n || c.continent !== land[k].g) no(k, "name or continent differ from world.js");
  for (const l of ["en", "de"]) { const t = c.clue?.[l]; if (typeof t !== "string" || t.length < 5 || t.length > 110) no(k, `clue in ${l} is missing or too long`); else if (texts[t]) no(k, `same clue as ${texts[t]}`); else texts[t] = k; } if (/\b(fuer|ueber|Strasse[^)]|gruen|weiss|schwaerz)/.test(c.clue.de)) no(k, "German without umlauts or ß");
  if (!c.parts?.length || c.parts.some(p => !d.signs[p])) { no(k, "a part is not in signs"); continue; } const fit = ps => need.filter(x => x !== k && ps.every(p => d.signs[p].on.includes(x)));
  for (const p of c.parts) if (!d.signs[p].on.includes(k)) no(k, `is not in the list of ${p}`); if (!same(fit(c.parts), Object.keys(c.left))) no(k, `also fits ${fit(c.parts)}, explained ${Object.keys(c.left)}`); if (c.combination !== (c.parts.length > 1 && c.parts.every(p => fit([p]).length))) no(k, "combination is wrong");
  if (!["sure", "not sure"].includes(c.sure)) no(k, `sure: ${c.sure}`); if (c.sure === "not sure" && !c.open) no(k, "not sure without a reason"); if (new Set(c.sources.map(s => host(s.u))).size < 2) no(k, "fewer than two sites"); for (const s of c.sources) if (!/^https:\/\/\S+$/.test(s.u) || !["page", "repo"].includes(s.read)) no(k, `source ${s.u}`);
  for (const o of [...c.ours, ...(c.more || [])]) { for (const f of [o.img, o.photo]) if (f && !fs.existsSync(path.join(root, f))) no(k, `no picture ${f}`); if (o.photo && !free[o.photo.replace("geoguessr/learn/", "")]) no(k, `no author and license for ${o.photo}`); }
  for (const o of c.more || []) if (!d.signs[o.sign]?.on.includes(k) || !o.sources?.length) no(k, `${o.sign}: wrong country or no source`);
}
const list = Object.entries(all), cell = t => t.replace(/\|/g, "/"), weak = list.filter(([, c]) => c.sure !== "sure"), single = list.filter(([, c]) => c.sure === "sure" && c.one_page), more = list.filter(([, c]) => c.more), left = list.filter(([, c]) => Object.keys(c.left).length), miss = {}; for (const [k, c] of list) for (const p of c.picture_missing || []) (miss[p] ||= []).push(c.name);
const md = `# The simplest clue for each country

Research for one quiz about all ${need.length} countries with official Street View. All clues with sources are in \`clues.json\`, this file is written by \`node tools/plan/clues_check.js --write\`.

${list.length} of ${need.length} countries: ${list.length - weak.length} sure, ${weak.length} not sure, ${list.filter(([, c]) => c.combination).length} combinations of two or three signs. The check counts for each clue which other countries have all its signs. Lists marked data come from our own data. The others were written by hand for this and hold the countries that matter for the clue, so they can lack a country elsewhere.

## Open: not sure

| Country | Clue | Why |
|---|---|---|
${weak.map(([, c]) => `| ${c.name} | ${cell(c.clue.en)} | ${cell(c.open)} |`).join("\n")}

## Two sources, but the sign that decides was read on one site only

The other source is for the rest of the clue. Nothing speaks against these, but look at some places in the game before the quiz is built. What was only seen in search results is not counted anywhere.

| Country | Clue | Sign |
|---|---|---|
${single.map(([, c]) => `| ${c.name} | ${cell(c.clue.en)} | ${c.one_page.map(p => d.signs[p].en).join(", ")} |`).join("\n")}

## Another country fits, too

The quiz should accept or never offer these side by side without the second sign.

| Country | Clue | Also fits |
|---|---|---|
${left.map(([, c]) => `| ${c.name} | ${cell(c.clue.en)} | ${Object.entries(c.left).map(([x, t]) => `${land[x].n}: ${cell(t)}`).join("<br>")} |`).join("\n")}

## More signs that help, not needed for the clue

What one sees of Google's own cars, and other things. All are drawn.

| Country | Sign | Source |
|---|---|---|
${more.flatMap(([, c]) => c.more.map(o => `| ${c.name} | ${cell(d.signs[o.sign].en)} | ${o.sources.map(s => s.u).join(" ")} |`)).join("\n")}

## Signs without a picture of ours

The others are drawn in \`geoguessr/learn/img/world-clues\` by \`learn/tools/clue_signs.py\`. For six there is a real photo, too, with its author in \`data/world-clues-photos.js\`. These stay text, because the picture would be a brand or nothing free was found:

| Sign | For |
|---|---|
${Object.entries(miss).map(([p, n]) => `| ${d.signs[p].en} | ${n.join(", ")} |`).join("\n")}

## All clues

| Country | Clue | German | |
|---|---|---|---|
${list.map(([, c]) => `| ${c.name} | ${cell(c.clue.en)} | ${cell(c.clue.de)} | ${c.sure === "sure" ? "" : "not sure"} |`).join("\n")}
`, file = path.join(__dirname, "CLUES.md");
if (process.argv.includes("--write")) fs.writeFileSync(file, md); else if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== md) no("CLUES.md", "is old: node tools/plan/clues_check.js --write");
for (const b of bad) console.log("FAIL " + b); console.log(`${list.length} of ${need.length} countries: ${list.length - weak.length} sure, ${weak.length} not sure, ${single.length} with one site for the sign that decides`); console.log(bad.length ? `${bad.length} FAILED` : "ALL PASSED"); process.exit(bad.length ? 1 : 0);

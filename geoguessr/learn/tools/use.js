// How useful each view is for GeoGuessr: writes learn/use.js. node geoguessr/learn/tools/use.js <use.json>
// The scores come from the plan (tools/plan/use.json: use 1 to 3, why, and the order for a beginner). Only what the pages show is taken over. Texts in German: tools/de/ui.txt, use.js
"use strict";
const fs = require("fs"), path = require("path"), L = path.join(__dirname, ".."), from = process.argv[2] || path.join(__dirname, "../../../tools/plan/use.json");
if (!fs.existsSync(from)) { console.error(`No ${from}. Give the use.json of the plan`); process.exit(2); }
const w = {}; new Function("window", fs.readFileSync(path.join(L, "catalog.js"), "utf8"))(w); const { views, start } = JSON.parse(fs.readFileSync(from, "utf8")), maps = w.LEARN_CATALOG.maps, bad = [];
const rows = maps.map(m => `  ${JSON.stringify(m.key)}:{${m.modes.map(o => { const u = views[`${m.key}/${o.id}`]; if (!u || ![1, 2, 3].includes(u.use) || !u.why) { bad.push(`${m.key}/${o.id}`); return ""; } return `${JSON.stringify(String(o.id))}:[${u.use}, ${JSON.stringify(u.why)}]`; }).join(", ")}}`);
const first = start.map(s => s.view).filter((v, i, a) => a.findIndex(x => x.split("/")[0] === v.split("/")[0]) === i).slice(0, 3); // three different maps
for (const v of first) { const [k, id] = v.split("/"); if (!maps.find(m => m.key === k)?.modes.some(o => String(o.id) === id)) bad.push("start: " + v); }
if (bad.length) { console.error("Missing or wrong: " + bad.join(", ")); process.exit(1); }
fs.writeFileSync(path.join(L, "use.js"), `/* Made by tools/use.js, do not edit. How useful each view is for GeoGuessr: 3 essential, 2 useful, 1 extra, and why. HIST.use reads it (history.js) */\n"use strict";\nwindow.LEARN_USE = {\n${rows.join(",\n")}\n};\nwindow.LEARN_CATALOG.start = ${JSON.stringify(first)}; // offered to new visitors, "<map>/<view>"\n`);
console.log(`use.js: ${Object.keys(views).length} views, start ${first.join(", ")}`);

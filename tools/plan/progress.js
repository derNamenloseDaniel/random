// How many countries have a quiz of their own, for the roadmap: node tools/plan/progress.js   (part of tools/release/build.sh)
// Counted are the countries with a clue that says where in the country one is ("best" in countries.json). For the others, such as Monaco, no such quiz makes sense. Writes the line COUNTRIES in learn/version.js.
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "../.."), file = path.join(root, "geoguessr/learn/version.js"), window = {}; new Function("window", fs.readFileSync(path.join(root, "geoguessr/learn/catalog.js"), "utf8"))(window);
const have = new Set(window.LEARN_CATALOG.maps.map(m => m.country === "USA" ? "United States" : m.country)), all = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, "countries.json"), "utf8"))).filter(c => c.best), n = all.filter(c => have.has(c.name)).length;
const LINE = /const COUNTRIES = \[\d+, \d+\];/, old = fs.readFileSync(file, "utf8"); if (!LINE.test(old)) { console.log("FAIL progress.js: no line COUNTRIES in version.js"); process.exit(1); }
const now = old.replace(LINE, `const COUNTRIES = [${n}, ${all.length}];`); if (now !== old) fs.writeFileSync(file, now); console.log(`countries with a quiz: ${n} of ${all.length}`); if (process.argv[2] === "-v") console.log("still to do: " + all.filter(c => !have.has(c.name)).map(c => c.name).join(", "));

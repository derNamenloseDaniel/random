/* All texts of the pages with quiz.js, for mentions.py and tests/mention_check.js: node mention_texts.js > texts.json
   {key of the page: [[layer, item, row, text], ...], "#": {key: id of its texts}}. item and row are empty for texts about a group, a lesson step or the whole page */
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../.."), out = {};
const NOROW = /^(Postal codes?|Postal code|Phone codes?|Since 2017|Plates|Other plates|Phone)$/; // numbers and letters, no places
for (const f of fs.readdirSync(dir).filter(f => /^learnable-/.test(f))) {
  const h = fs.readFileSync(path.join(dir, f), "utf8"); if (!h.includes("learn/quiz.js")) continue; const w = {};
  for (const m of h.matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g)) { if (m[1] ? !/learn\/data\//.test(m[1]) : !m[2].includes("LEARN")) continue; new Function("window", `with (window) {${m[1] ? fs.readFileSync(path.join(dir, m[1]), "utf8") : m[2]}}`)(w); }
  const C = w.LEARN, D = w.LEARN_DATA, o = out[C.key] = [], add = (l, k, r, t) => { if (t) o.push([l, k, r, String(t).replace(/<p class="photo"[\s\S]*?<\/p>|<small>Photo: [\s\S]*?<\/small>|<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, "\u0001").replace(/&nbsp;/g, " ")]); };
  for (const l of C.layers) {
    for (const g of Object.values(l.groups)) { add(l.id, "", "", g.k); for (const q of g.ways || []) add(l.id, "", "", q[1]); } for (const k in l.hints || {}) add(l.id, k, "", l.hints[k]);
    const it = D.layers[l.id]?.items || {}; for (const k in it) { const v = it[k]; if (l.ask === "number" && !v.line) add(l.id, k, "Name", v.n); if (v.from) { add(l.id, k, "From", v.from); add(l.id, k, "To", v.to); for (const x of v.via || []) add(l.id, k, "Via", x); } if (v.but) add(l.id, k, "", v.but); for (const [n, t] of v.more || []) if (!NOROW.test(n)) add(l.id, k, n, t); }
  }
  for (const s of C.lesson || []) { const l = s.layer || C.layers[0].id; add(l, "", "", s.html); for (const k in s.rows || {}) add(l, "", "", s.rows[k]); for (const k in s.about || {}) add(l, "", "", s.about[k]); for (const q of s.words || []) add(l, "", "", q[2]); if (s.parts && s.parts !== true) for (const p of Object.values(s.parts)) add(l, "", "", p.t); for (const t of s.steps || []) add(l, "", "", t); }
  for (const r of Object.values(C.regions || {})) add(C.layers[0].id, "", "", r.t); add("", "", "", C.intro);
}
const id = o => require("crypto").createHash("sha1").update(JSON.stringify(o)).digest("hex").slice(0, 10); // tells whether the texts have changed since the places were looked up
if (require.main === module) process.stdout.write(JSON.stringify({...out, "#":Object.fromEntries(Object.entries(out).map(([k, o]) => [k, id(o)]))})); else module.exports = Object.fromEntries(Object.entries(out).map(([k, o]) => [k, id(o)]));
